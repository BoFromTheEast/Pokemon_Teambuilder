function AboutUs({ onBack }) {
  return (
    <section className="about-page" aria-labelledby="about-heading">
      <div className="about-card">
        <h1 id="about-heading">About Pokémon Teambuilder</h1>
        <p>
          Created for SE/ComS319 Construction of User Interfaces at Iowa State
          University in Spring 2024.
        </p>
        <h2>Students</h2>
        <ul>
          <li><strong>Bo Oo</strong> <a href="mailto:bhoo@iastate.edu">bhoo@iastate.edu</a></li>
          <li><strong>Ponciano Ramirez</strong> <a href="mailto:pramirez4@iastate.edu">pramirez4@iastate.edu</a></li>
        </ul>
        <h2>Instructor</h2>
        <ul>
          <li><strong>Dr. Ali Jannesari</strong> <a href="mailto:ajannesari@isu.edu">ajannesari@isu.edu</a></li>
        </ul>
        <button type="button" className="about-back" onClick={onBack}>Back</button>
      </div>
    </section>
  );
}

export default AboutUs;
