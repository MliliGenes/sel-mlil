const Footer = () => {
  return (
    <footer className="py-16 sm:py-18 lg:py-22 lg:pb-18 px-4 sm:px-6 lg:px-8">
      <p className="text-sm sm:text-md font-light text-white/50 leading-relaxed max-w-3xl">
        Designed in{" "}
        <a
          href="https://www.figma.com/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Figma
        </a>
        , built in{" "}
        <a
          href="https://zed.dev/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Zed
        </a>
        . Powered by{" "}
        <a
          href="https://react.dev/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          React
        </a>
        ,{" "}
        <a
          href="https://vitejs.dev/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Vite
        </a>
        ,{" "}
        <a
          href="https://tailwindcss.com/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Tailwind
        </a>
        ,{" "}
        <a
          href="https://gsap.com/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          GSAP
        </a>{" "}
        and{" "}
        <a
          href="https://threejs.org/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Three.js
        </a>
        . Shipped on{" "}
        <a
          href="https://vercel.com/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Vercel
        </a>
        . Type set in{" "}
        <a
          href="https://rsms.me/inter/"
          target="_blank"
          rel="noreferrer noopener"
          className="text-white/70 font-normal hover:text-white transition-colors"
        >
          Inter
        </a>
        .
      </p>
    </footer>
  );
};

export default Footer;
