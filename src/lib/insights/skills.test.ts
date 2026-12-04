import { describe, expect, it } from "vitest";
import { extractSkills, htmlToText, inferArea, isTechJob, normalizeText } from "./skills";

describe("htmlToText", () => {
  it("decodifica HTML escapado (formato do Greenhouse) e remove as tags", () => {
    const html = "&lt;p&gt;Vaga &amp;amp; benefícios&lt;/p&gt;&lt;ul&gt;&lt;li&gt;React&lt;/li&gt;&lt;/ul&gt;";
    expect(htmlToText(html)).toBe("Vaga & benefícios\nReact");
  });

  it("transforma <br> e fim de parágrafo em quebra de linha", () => {
    expect(htmlToText("<p>Linha 1<br>Linha 2</p><p>Linha 3</p>")).toBe(
      "Linha 1\nLinha 2\nLinha 3",
    );
  });

  it("descarta conteúdo de <script> e <style>", () => {
    expect(htmlToText("<style>.a{}</style><p>Oi</p><script>alert(1)</script>")).toBe("Oi");
  });
});

describe("normalizeText", () => {
  it("tira acentos e põe em minúsculas", () => {
    expect(normalizeText("Programação em AÇÃO")).toBe("programacao em acao");
  });
});

describe("extractSkills", () => {
  it("acha skills pelo nome e pelos sinônimos, devolvendo o nome canônico", () => {
    const text = "Experiência com ReactJS, Node e TypeScript. Desejável: k8s.";
    expect(extractSkills(text)).toEqual(["TypeScript", "React", "Node.js", "Kubernetes"]);
  });

  it("entende skills com símbolos (C#, C++, .NET)", () => {
    expect(extractSkills("Vaga para C#, C++ e .NET")).toEqual(["C#", "C++", ".NET"]);
  });

  it("não conta o 'js' de 'react.js' ou 'node.js' como JavaScript", () => {
    expect(extractSkills("Stack: React.js e Node.js")).toEqual(["React", "Node.js"]);
  });

  it("não confunde Java com JavaScript", () => {
    expect(extractSkills("Somente JavaScript")).toEqual(["JavaScript"]);
  });

  it("não marca palavras comuns em inglês como skills (go, express, rest)", () => {
    const text = "We go above and beyond to express ideas to the rest of the team";
    expect(extractSkills(text)).toEqual([]);
  });

  it("acha Go e REST pelos sinônimos", () => {
    expect(extractSkills("Back-end em Golang com APIs REST")).toEqual(["Go", "REST"]);
  });

  it("ignora acentos e maiúsculas", () => {
    expect(extractSkills("Arquitetura de MICROSSERVIÇOS")).toEqual(["Microsserviços"]);
  });
});

describe("inferArea", () => {
  it.each([
    ["Desenvolvedor Front-end Júnior", "frontend"],
    ["Backend Developer (Node.js)", "backend"],
    ["Pessoa Desenvolvedora Full Stack", "fullstack"],
    ["Fullstack Engineer", "fullstack"],
    ["Analista de Dados Jr", "dados"],
    ["Data Engineer", "dados"],
    ["Desenvolvedor Mobile (Flutter)", "mobile"],
    ["Engenheiro iOS", "mobile"],
    ["Estágio em Desenvolvimento", "outra"],
  ])("%s → %s", (title, area) => {
    expect(inferArea(title)).toBe(area);
  });
});

describe("isTechJob", () => {
  it.each([
    "Desenvolvedor(a) Back-End Laravel - Júnior (Remoto)",
    "Pessoa Desenvolvedora Full Stack",
    "[ENGENHARIA] SENIOR SOFTWARE ENGINEER .NET",
    "Analista Desenvolvedor Junior",
    "Estágio em Desenvolvimento de Software",
    "Programa de Estágio - Inteligência Artificial / Desenvolvimento",
    "Analista de Dados Jr",
    "Data Engineer",
    "Analista de TI",
    "Desenvolvedor PLSQL",
  ])("é de tecnologia: %s", (title) => {
    expect(isTechJob(title)).toBe(true);
  });

  it.each([
    "Agente Stone - Consultor(a) Comercial Externo | Suzano/SP",
    "DESENVOLVEDOR DE MERCADO - região de Balsas MA",
    "DESENVOLVEDOR DE NEGÓCIOS AUTOMAÇÃO (EXTERNO)",
    "Programador de manutenção - Caminhões - Esteio/RS",
    "Programador(a) de Operação",
    "PROGRAMA JOVEM APRENDIZ | SANTA CRUZ DO SUL - RS",
    "Sales Executive VTEX ADS",
    "Growth Marketing Manager",
    "Técnico De Enfermagem - Telemonitoramento",
    "Legal intern",
  ])("não é de tecnologia: %s", (title) => {
    expect(isTechJob(title)).toBe(false);
  });
});
