export interface Project {
  id: number;
  name: string;
  description: string;
  url: string;
  repo: string;
  tags: string[];
  image: string;
}

export const projects: Project[] = [
  {
    id: 1,
    name: "webserv",
    description:
      "A non-blocking HTTP/1.1 web server written in C++98. Configured through JSON files, it supports multiple server blocks, static file serving, file upload and deletion, CGI execution, and custom error handling.",
    url: "",
    repo: "https://github.com/MliliGenes/42-webserv/",
    tags: ["C++98", "HTTP/1.1", "Makefile", "JSON"],
    image: "",
  },
  {
    id: 2,
    name: "minishell",
    description:
      "A POSIX shell implementation in C supporting pipes, redirections, environment variables, logical operators, subshells via parentheses, and a set of built-in commands.",
    url: "",
    repo: "https://github.com/MliliGenes/42-minishell/",
    tags: ["C", "Makefile", "Shell", "POSIX"],
    image: "",
  },
  {
    id: 3,
    name: "cub3D",
    description:
      "A 3D maze renderer built from scratch in C using raycasting — inspired by Wolfenstein 3D. Handles textured walls, sprite rendering, and real-time player movement through a map parsed from a custom scene file format.",
    url: "",
    repo: "https://github.com/MliliGenes/42-cub3D/",
    tags: ["C", "Makefile", "Raycasting", "Graphics"],
    image: "",
  },
  {
    id: 4,
    name: "inception",
    description:
      "A containerized web infrastructure provisioned entirely with Docker Compose. Runs Nginx, WordPress with PHP-FPM, and MariaDB across isolated services with persistent volumes, a private network, and environment-driven configuration.",
    url: "",
    repo: "https://github.com/MliliGenes/42-Inception",
    tags: ["Docker", "Nginx", "PHP-FPM", "MySQL"],
    image: "",
  },
  {
    id: 5,
    name: "lib-arena",
    description:
      "A memory allocation library in C built around the arena allocator pattern. Manages memory through region-based allocation, reducing fragmentation and enabling bulk frees, designed as part of the Trp ecosystem.",
    url: "https://lib-arena.vercel.app/",
    repo: "https://github.com/MliliGenes/lib-arena",
    tags: ["C", "Makefile", "Memory Management", "Arena"],
    image: "",
  },
  {
    id: 6,
    name: "TrpJSON",
    description:
      "A JSON parser written in C++98 using a single-pass recursive descent algorithm. Built on a polymorphic value model with a custom RAII smart pointer for memory safety.",
    url: "https://trp-json.vercel.app/",
    repo: "https://github.com/MliliGenes/TrpJSON",
    tags: ["C++98", "JSON", "Parser", "Memory Management"],
    image: "",
  },
  {
    id: 7,
    name: "TrpSchema",
    description:
      "A JSON schema validation library built on top of TrpJSON. Exposes a Zod-like fluent API in C++98, performing AST-based validation with structured error reporting and full RAII memory management.",
    url: "https://trp-schema.vercel.app",
    repo: "https://github.com/MliliGenes/TrpSchema",
    tags: ["C++98", "JSON", "Schema", "Validation"],
    image: "",
  },
];