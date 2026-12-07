import type Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { extractSources } from "./sources";

type Block = Anthropic.Beta.BetaContentBlock;

function searchResult(results: { url: string; title: string }[]): Block {
  return {
    type: "web_search_tool_result",
    tool_use_id: "srvtoolu_1",
    content: results.map((r) => ({
      type: "web_search_result",
      url: r.url,
      title: r.title,
      page_age: null,
      encrypted_content: "x",
    })),
  } as Block;
}

describe("extractSources", () => {
  it("RN-P1: extracts unique https sources from search results", () => {
    const content = [
      searchResult([
        { url: "https://acme.com/sobre", title: "Sobre a ACME" },
        { url: "http://acme.com/inseguro", title: "Sem https" },
        { url: "javascript:alert(1)", title: "XSS" },
      ]),
      searchResult([{ url: "https://acme.com/sobre", title: "Repetida" }]),
      {
        type: "text",
        text: "A ACME usa Go.",
        citations: [
          {
            type: "web_search_result_location",
            url: "https://blog.acme.com/stack",
            title: "Nossa stack",
            cited_text: "usamos Go",
            encrypted_index: "y",
          },
        ],
      } as Block,
    ];

    expect(extractSources(content)).toEqual([
      { title: "Sobre a ACME", url: "https://acme.com/sobre" },
      { title: "Nossa stack", url: "https://blog.acme.com/stack" },
    ]);
  });

  it("RN-P1: search tool error yields no sources", () => {
    const error = {
      type: "web_search_tool_result",
      tool_use_id: "srvtoolu_1",
      content: { type: "web_search_tool_result_error", error_code: "unavailable" },
    } as Block;

    expect(extractSources([error])).toEqual([]);
  });

  it("usa o domínio quando a fonte não tem título", () => {
    expect(extractSources([searchResult([{ url: "https://acme.com/x", title: " " }])])).toEqual([
      { title: "acme.com", url: "https://acme.com/x" },
    ]);
  });
});
