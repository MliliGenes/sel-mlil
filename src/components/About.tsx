const About = () => {
  return (
    <section className="py-18 sm:py-20 lg:py-22 px-4 sm:px-6 lg:px-8">
      <h2 className="text-xl uppercase font-bold mb-10 sm:mb-12 lg:hidden">About</h2>
      <div className="flex flex-col gap-5 sm:gap-6 max-w-3xl">
        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          I'm <span className="text-white font-normal">Saad</span>, a software engineer who likes building{" "}
          <span className="text-white font-normal">systems</span>. Not just web, not just low-level. Wherever
          the problem lives, I want to understand it deeply enough to solve it cleanly.
        </p>

        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          That's what <span className="text-white font-normal">1337</span> gave me. Not a curriculum, but a
          way of thinking. No teachers, no handholding. Just real problems, real teammates, and the habit of{" "}
          <span className="text-white font-normal">figuring things out</span>.
        </p>

        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          Beyond the curriculum, I worked alongside a dev team at{" "}
          <span className="text-white font-normal">1337</span> building a purchase request platform for{" "}
          <span className="text-white font-normal">OCP</span>. I also designed and shipped a full rework of
          the <span className="text-white font-normal">1337 admission admin panel</span>, owning the product
          from concept to implementation.
        </p>

        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          On the design side, I crafted the complete{" "}
          <span className="text-white font-normal">visual identity</span> for{" "}
          <a href="https://www.leetsolutions.ma" target="_blank" rel="noopener noreferrer" className="text-white font-normal underline underline-offset-4 decoration-white/20 hover:decoration-white transition-all">Leet Solutions</a>
          , an industrial tech startup born out of the 1337 ecosystem, working with partners like OCP and Tanger Med.
        </p>

        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          I do my best work at the intersection of{" "}
          <span className="text-white font-normal">structure and creativity</span>. When I'm not writing code,
          I make <span className="text-white font-normal">digital art</span>. Distorted, monochromatic,
          textured. The place where I get to say what doesn't fit into a pull request.
        </p>

        <p className="text-base sm:text-lg font-light text-white/60 leading-relaxed">
          Outside of all that, <span className="text-white font-normal">books</span>,{" "}
          <span className="text-white font-normal">movies</span>, and a tendency to explore my own mind more
          than is probably necessary.
        </p>
      </div>
    </section>
  );
};

export default About;