export const profile = {
  name: 'Saad El Mlili',
  roles: ['Full Stack Engineer', 'UX/UI Designer'],
  statement: 'I build things that work exactly as described. Nothing less, nothing more.',
  keywords: ['build', 'design', 'ship', 'think', 'feel'],
  bio: [
    "I'm Saad, a software engineer who likes building systems. Not just web, not just low-level. Wherever the problem lives, I want to understand it deeply enough to solve it cleanly.",
    "That's what 1337 gave me. Not a curriculum, but a way of thinking. No teachers, no handholding. Just real problems, real teammates, and the habit of figuring things out.",
    'Beyond the curriculum, I worked alongside a dev team at 1337 building a purchase request platform for OCP. I also designed and shipped a full rework of the 1337 admission admin panel, owning the product from concept to implementation.',
    'On the design side, I crafted the complete visual identity for Leet Solutions, an industrial tech startup born out of the 1337 ecosystem, working with partners like OCP and Tanger Med.',
    "I do my best work at the intersection of structure and creativity. When I'm not writing code, I make digital art. Distorted, monochromatic, textured. The place where I get to say what doesn't fit into a pull request.",
    'Outside of all that, books, movies, and a tendency to explore my own mind more than is probably necessary.',
  ],
  links: [
    { label: 'GitHub', url: 'https://github.com/mliligenes' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/saad-el-mlili-97616b273' },
    { label: 'CodePen', url: 'https://codepen.io/sel-mlil' },
    { label: 'Instagram', url: 'https://instagram.com/elmlili_saad' },
  ],
  /**
   * Anchors overlaid on a bio paragraph. `paragraph` is the index into `bio`.
   * The paragraph copy itself is never rewritten — only a span of it becomes a link.
   */
  bioLinks: [
    { paragraph: 3, label: 'Leet Solutions', url: 'https://www.leetsolutions.ma' },
  ],
} satisfies {
  name: string;
  roles: string[];
  statement: string;
  keywords: string[];
  bio: string[];
  links: { label: string; url: string }[];
  bioLinks: { paragraph: number; label: string; url: string }[];
};
