export type Project = {
  slug: string;
  title: string;
  summary: string;
  repo: string;
  links: { label: string; href: string }[];
  stack: string[];
  details?: string[];
  highlights?: string[];
  thumb?: string;
};

type ProjectOptions = { live?: string; thumb?: string };

const project = (slug: string, title: string, summary: string, repo: string, stack: string[], options: ProjectOptions = {}): Project => ({
  slug, title, summary, repo,
  links: [{ label: 'GitHub', href: repo }, ...(options.live ? [{ label: 'Live site', href: options.live }] : [])],
  stack,
  details: [],
  highlights: [],
  thumb: options.thumb ?? '',
});

export const projects: Project[] = [
  project('webserv', 'webserv', 'A non-blocking HTTP/1.1 web server written in C++98. Configured through JSON files, it supports multiple server blocks, static file serving, file upload and deletion, CGI execution, and custom error handling.', 'https://github.com/MliliGenes/42-webserv/', ['C++98', 'HTTP/1.1', 'Makefile', 'JSON'], { thumb: '/projects_thumbnails/portfolio-thumbnails-v2/webserv.webp' }),
  project('minishell', 'minishell', 'A POSIX shell implementation in C supporting pipes, redirections, environment variables, logical operators, subshells via parentheses, and a set of built-in commands.', 'https://github.com/MliliGenes/42-minishell/', ['C', 'Makefile', 'Shell', 'POSIX'], { thumb: '/projects_thumbnails/portfolio-thumbnails-v2/minishell.webp' }),
  project('cub3d', 'cub3D', 'A 3D maze renderer built from scratch in C using raycasting — inspired by Wolfenstein 3D. Handles textured walls, sprite rendering, and real-time player movement through a map parsed from a custom scene file format.', 'https://github.com/MliliGenes/42-cub3D/', ['C', 'Makefile', 'Raycasting', 'Graphics'], { thumb: '/projects_thumbnails/portfolio-thumbnails-v2/cub3d.webp' }),
  project('inception', 'inception', 'A containerized web infrastructure provisioned entirely with Docker Compose. Runs Nginx, WordPress with PHP-FPM, and MariaDB across isolated services with persistent volumes, a private network, and environment-driven configuration.', 'https://github.com/MliliGenes/42-Inception', ['Docker', 'Nginx', 'PHP-FPM', 'MySQL'], { thumb: '/projects_thumbnails/portfolio-thumbnails-v2/inception.webp' }),
  project('lib-arena', 'lib-arena', 'A memory allocation library in C built around the arena allocator pattern. Manages memory through region-based allocation, reducing fragmentation and enabling bulk frees, designed as part of the Trp ecosystem.', 'https://github.com/MliliGenes/lib-arena', ['C', 'Makefile', 'Memory Management', 'Arena'], { live: 'https://lib-arena.vercel.app/', thumb: '/projects_thumbnails/portfolio-thumbnails-v2/lib-arena.webp' }),
  project('trpjson', 'TrpJSON', 'A JSON parser written in C++98 using a single-pass recursive descent algorithm. Built on a polymorphic value model with a custom RAII smart pointer for memory safety.', 'https://github.com/MliliGenes/TrpJSON', ['C++98', 'JSON', 'Parser', 'Memory Management'], { live: 'https://trp-json.vercel.app/', thumb: '/projects_thumbnails/portfolio-thumbnails-v2/TrpJson.webp' }),
  project('trpschema', 'TrpSchema', 'A JSON schema validation library built on top of TrpJSON. Exposes a Zod-like fluent API in C++98, performing AST-based validation with structured error reporting and full RAII memory management.', 'https://github.com/MliliGenes/TrpSchema', ['C++98', 'JSON', 'Schema', 'Validation'], { live: 'https://trp-schema.vercel.app', thumb: '/projects_thumbnails/portfolio-thumbnails-v2/TrpSchema.webp' }),
  {
    ...project(
      'nook',
      'Nook',
      'Nook is a community platform that gives students a welcoming place to share what they are thinking and building, connect with one another, and learn through friendly competition. Its feed brings together thoughts, code snippets, images, and videos; direct messages, group spaces with channels, and Code Arena support conversation, collaboration, and 1v1 or 2v2 coding matches.',
      'https://github.com/MliliGenes/ft-transcendence',
      ['Next.js', 'NestJS', 'PostgreSQL', 'Socket.IO', 'RabbitMQ', 'Docker Compose'],
      { thumb: '/projects_thumbnails/portfolio-thumbnails-v2/NOOK_ft_transcendance.webp' },
    ),
    highlights: [
      'Product Owner and Technical Lead; built the User service and shared Next.js client foundation.',
      'Implemented authentication and social flows, group/channel and attachment APIs, profile sync, and the Feed backend/UI.',
      'Implemented Nginx and monitoring infrastructure with guidance from elakhfif.',
    ],
  },
];
