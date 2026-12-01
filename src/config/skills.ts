// Dicionário de skills usado para extrair tecnologias das descrições das vagas.
// - name: nome canônico (é o que fica salvo em jobs.skills)
// - aliases: outras formas de escrever. Escreva em minúsculas e sem acento,
//   porque a descrição é normalizada assim antes da busca.
// O próprio nome canônico (em minúsculas) também é procurado, a não ser que
// `ignoreName` seja true: útil quando o nome é uma palavra comum em inglês
// ("go", "express", "rest") e só os sinônimos são confiáveis.

export type SkillDefinition = {
  name: string;
  aliases?: string[];
  ignoreName?: boolean;
};

export const SKILLS: SkillDefinition[] = [
  // Linguagens
  { name: "JavaScript", aliases: ["js", "ecmascript"] },
  { name: "TypeScript", aliases: ["ts"] },
  { name: "Python" },
  { name: "Java" },
  { name: "Kotlin" },
  { name: "C#", aliases: ["csharp", "c sharp"] },
  { name: "C++", aliases: ["cpp"] },
  { name: "Go", aliases: ["golang"], ignoreName: true },
  { name: "Rust" },
  { name: "PHP" },
  { name: "Ruby" },
  { name: "Swift" },
  { name: "Dart" },
  { name: "Elixir" },
  { name: "Scala" },
  { name: "SQL" },

  // Front-end
  { name: "React", aliases: ["react.js", "reactjs"] },
  { name: "Next.js", aliases: ["nextjs", "next js"] },
  { name: "Vue", aliases: ["vue.js", "vuejs"] },
  { name: "Angular", aliases: ["angularjs"] },
  { name: "Svelte" },
  { name: "HTML", aliases: ["html5"] },
  { name: "CSS", aliases: ["css3"] },
  { name: "Tailwind", aliases: ["tailwindcss", "tailwind css"] },
  { name: "Sass", aliases: ["scss"] },
  { name: "Redux" },

  // Back-end
  { name: "Node.js", aliases: ["node", "nodejs", "node js"] },
  { name: "Express", aliases: ["express.js", "expressjs"], ignoreName: true },
  { name: "NestJS", aliases: ["nest.js", "nest js"] },
  { name: ".NET", aliases: ["dotnet", "asp.net", "net core"] },
  { name: "Spring", aliases: ["spring boot", "springboot"] },
  { name: "Django" },
  { name: "Flask" },
  { name: "FastAPI" },
  { name: "Laravel" },
  { name: "Rails", aliases: ["ruby on rails"] },
  { name: "GraphQL" },
  { name: "REST", aliases: ["restful", "api rest", "apis rest", "rest api", "rest apis"], ignoreName: true },
  { name: "Microsserviços", aliases: ["microsservicos", "microservices", "microsservico"] },

  // Mobile
  { name: "React Native" },
  { name: "Flutter" },
  { name: "Android" },
  { name: "iOS" },

  // Dados
  { name: "PostgreSQL", aliases: ["postgres"] },
  { name: "MySQL" },
  { name: "MongoDB", aliases: ["mongo"] },
  { name: "Redis" },
  { name: "Elasticsearch" },
  { name: "Kafka" },
  { name: "RabbitMQ" },
  { name: "Pandas" },
  { name: "Spark", aliases: ["pyspark"] },
  { name: "Power BI", aliases: ["powerbi"] },
  { name: "Machine Learning", aliases: ["aprendizado de maquina"] },

  // Infra e ferramentas
  { name: "Docker" },
  { name: "Kubernetes", aliases: ["k8s"] },
  { name: "AWS", aliases: ["amazon web services"] },
  { name: "Azure" },
  { name: "GCP", aliases: ["google cloud"] },
  { name: "Terraform" },
  { name: "Linux" },
  { name: "Git" },
  { name: "CI/CD", aliases: ["ci cd", "github actions", "gitlab ci"] },

  // Testes e práticas
  { name: "Testes automatizados", aliases: ["testes unitarios", "unit tests", "testes automatizados", "tdd"] },
  { name: "Jest" },
  { name: "Cypress" },
  { name: "Playwright" },
  { name: "Scrum", aliases: ["metodologias ageis", "agile"] },
];
