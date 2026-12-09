import webserv from '../assets/project-art/webserv.svg?raw';
import minishell from '../assets/project-art/minishell.svg?raw';
import cub3d from '../assets/project-art/cub3d.svg?raw';
import inception from '../assets/project-art/inception.svg?raw';
import libArena from '../assets/project-art/lib-arena.svg?raw';
import trpjson from '../assets/project-art/trpjson.svg?raw';
import trpschema from '../assets/project-art/trpschema.svg?raw';
import nook from '../assets/project-art/nook.svg?raw';

// Inline SVG sources keyed by project slug. They inherit the CSS theme tokens
// and expose grouped ids for the GSAP entrance in project-art-motion.
export const projectArt: Record<string, string> = {
  webserv, minishell, cub3d, inception, 'lib-arena': libArena, trpjson, trpschema, nook,
};
