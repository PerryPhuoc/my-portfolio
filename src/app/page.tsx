import styles from "./page.module.css";
import ProjectCard from "@/components/ProjectCard";
import { projects } from "@/data/projects";
import { profile } from "@/data/profile";
import Logo from "@/components/Logo";

export default function Home() {
  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <Logo />

        <div className={styles.navLinks}>
          <a href="#about">About</a>
          <a href="#skills">Skills</a>
          <a href="#experience">Experience</a>
          <a href="#projects">Projects</a>
          <a href="#contact">Contact</a>
        </div>
      </nav>

      <section className={styles.hero}>
        <p className={styles.eyebrow}>BACKEND-FOCUSED FULLSTACK DEVELOPER</p>

        <h1>
          I build systems
          <br />
          that <span>work.</span>
        </h1>

        <p className={styles.description}>
          I build scalable server-side architectures and optimized database
          systems while connecting them with seamless frontend experiences.
        </p>

        <div className={styles.actions}>
          <a className={styles.primaryButton} href="#projects">
            View Projects
          </a>

          <a
            className={styles.secondaryButton}
            href="https://github.com/PerryPhuoc"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </section>

      <section id="about" className={styles.section}>
        <p className={styles.sectionLabel}>01 — ABOUT</p>

        <h2>{profile.title}</h2>

        <p>{profile.summary}</p>

        <div className={styles.profileMeta}>
          <div>
            <span>Location</span>
            <strong>{profile.location}</strong>
          </div>

          <div>
            <span>Education</span>
            <strong>{profile.education.school}</strong>
          </div>

          <div>
            <span>GPA</span>
            <strong>{profile.education.gpa}</strong>
          </div>
        </div>
      </section>

      <section id="skills" className={styles.section}>
        <p className={styles.sectionLabel}>02 — SKILLS</p>

        <h2>Technical foundation.</h2>

        <div className={styles.skills}>
          {profile.skills.map((group) => (
            <div className={styles.skillGroup} key={group.category}>
              <h3>{group.category}</h3>

              <div className={styles.skillList}>
                {group.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="experience" className={styles.section}>
        <p className={styles.sectionLabel}>03 — EXPERIENCE</p>

        <h2>Where I&apos;ve worked.</h2>

        <div className={styles.experience}>
          {profile.experience.map((experience) => (
            <article
              className={styles.experienceItem}
              key={`${experience.company}-${experience.role}`}
            >
              <div className={styles.experienceHeader}>
                <div>
                  <h3>{experience.role}</h3>
                  <p>{experience.company}</p>
                </div>

                <span>{experience.period}</span>
              </div>

              <p className={styles.experienceLocation}>
                {experience.location}
              </p>

              <p className={styles.experienceDescription}>
                {experience.description}
              </p>

              <div className={styles.experienceTechnologies}>
                {experience.technologies.map((technology, index) => (
                  <span key={technology}>{index > 0 && " · "}{technology}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="education" className={styles.section}>
        <p className={styles.sectionLabel}>04 — EDUCATION</p>

        <h2>Academic foundation.</h2>

        <div className={styles.education}>
          <div className={styles.educationHeader}>
            <div>
              <h3>{profile.education.degree}</h3>
              <p>{profile.education.school}</p>
            </div>

            <span>{profile.education.period}</span>
          </div>

          <div className={styles.educationMeta}>
            <span>GPA</span>
            <strong>{profile.education.gpa}</strong>
          </div>
        </div>
      </section>

      <section id="projects" className={styles.section}>
        <p className={styles.sectionLabel}>05 — PROJECTS</p>

        <h2>Selected work.</h2>

        <div className={styles.projects}>
          {projects.map((project) => (
            <ProjectCard key={project.title} project={project} />
          ))}
        </div>
      </section>

      <section id="contact" className={styles.section}>
        <p className={styles.sectionLabel}>06 — CONTACT</p>

        <h2>Let&apos;s build something.</h2>

        <a href="mailto:phuocpham5104@gmail.com">
          phuocpham5104@gmail.com
        </a>
      </section>

      <footer className={styles.footer}>
        <span>© 2026 Pham Viet Phuoc</span>
        <span>Backend-focused Fullstack Developer</span>
      </footer>
    </main>
  );
}