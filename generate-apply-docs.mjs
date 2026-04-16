/**
 * generate-apply-docs.mjs
 * Generates tailored CV + cover letter .docx files for each application.
 * Output: apply/[company]/milan_CV_[company].docx + milan_cover_letter_[company].docx
 */

import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, BorderStyle, WidthType, TabStopType, TabStopPosition
} from "docx";
import { writeFileSync, mkdirSync } from "fs";
import { join } from "path";

// ── Candidate constants ──────────────────────────────────────────────────────

const C = {
  name:     "Milan Budhathoki",
  email:    "mbudhathoki433@gmail.com",
  phone:    "+1 (870) 219-4461",
  linkedin: "linkedin.com/in/milan-budhathoki-3b634519a/",
  location: "New Richmond, WI",
};

// ── Experience (shared, accurate across all CVs) ─────────────────────────────

const EXPERIENCE = [
  {
    company: "Syngenta Crops",
    location: "Greensboro, NC",
    title: "Java Backend Developer",
    dates: "Aug 2022 – Present",
    bullets: [
      "Architected and deployed microservices for the Crop Analytics Platform using Spring Boot and Kafka, improving data pipeline reliability by 40%",
      "Built a GraphQL API Gateway aggregating multi-source data, reducing request overhead by 30%",
      "Led migration of genomics datasets to AWS RDS and S3, improving data retrieval by 45%",
      "Built real-time monitoring dashboards in Prometheus and Grafana across AWS EKS clusters",
      "Implemented Resilience4j circuit-breaking, retries, and bulkhead isolation for fault-tolerant data processing",
      "Migrated legacy reporting to event-driven architecture using AWS Lambda and SQS",
      "Secured REST APIs with Spring Security and OAuth2 for multi-tenant authentication",
      "Automated CI/CD pipelines with Jenkins and Terraform enabling zero-downtime releases",
      "Maintained 90%+ code coverage with JUnit, Mockito, and Postman validated through SonarQube",
      "Collaborated with data science teams to integrate ML models via APIs for yield forecasting",
      "Mentored junior developers on Spring design patterns, CI/CD automation, and resilient architecture",
    ],
  },
  {
    company: "State of New Mexico",
    location: "Remote",
    title: "Software Developer",
    dates: "Jul 2021 – Aug 2022",
    bullets: [
      "Modernized legacy applications into Spring Boot and Angular microservices for the state's Digital Transformation Program",
      "Designed and maintained Citizen Portal modules centralizing licensing, permits, and grants",
      "Automated ServiceNow workflows to replace manual processes, reducing processing time by 50%",
      "Optimized SQL and PL/SQL procedures in PostgreSQL, improving reporting performance by 25%",
      "Integrated SAML, OAuth2, and Spring Security for cross-agency identity federation",
      "Implemented centralized monitoring with ELK Stack, Prometheus, and Grafana",
      "Automated CI/CD pipelines using Jenkins and GitHub Actions deploying to Azure Kubernetes Service",
      "Achieved 85% test coverage using TDD with JUnit, Mockito, and Postman",
    ],
  },
  {
    company: "Leapfrog Technology",
    location: "Kathmandu, Nepal",
    title: "Full Stack Java Developer",
    dates: "May 2019 – Jun 2021",
    bullets: [
      "Built enterprise web applications using Spring Boot and Angular for clients in finance, healthcare, and logistics",
      "Implemented microservice-based architecture using Kafka and RabbitMQ for asynchronous communication",
      "Designed multi-tenant data pipelines using MongoDB and Cassandra for high-transaction applications",
      "Developed Angular Material UI components using RxJS for reactive data handling",
      "Implemented JWT and Spring Security for token-based authentication",
      "Automated CI/CD workflows with Jenkins and Docker deploying to Pivotal Cloud Foundry",
    ],
  },
  {
    company: "Project Alfred",
    location: "Adelaide, Australia",
    title: "Junior Java Developer",
    dates: "Sep 2018 – Apr 2019",
    bullets: [
      "Built a logistics and shipment tracking system using Spring MVC and AngularJS",
      "Developed and consumed REST and SOAP APIs integrating GPS data streams",
      "Implemented data persistence using Hibernate ORM and optimized MySQL queries",
      "Configured Jenkins and Maven pipelines to automate builds, tests, and deployments",
    ],
  },
];

const EDUCATION = [
  {
    degree: "M.S. Applied Digital Technology (Business Analytics)",
    school: "Arkansas State University",
    location: "Jonesboro, AR",
    date: "May 2025",
  },
  {
    degree: "B.Sc. Computer Science and Information Technology",
    school: "Deerwalk Institute of Technology",
    location: "Kathmandu, Nepal",
    date: "Dec 2019",
  },
];

// ── Per-company configuration ─────────────────────────────────────────────────

const COMPANIES = [
  {
    slug:    "giant_mind_solutions",
    name:    "Giant Mind Solutions",
    role:    "Senior Software Engineer – LLM Evaluation",
    contact: "Vidhya",
    email:   "vidhya.sampath@giantmindsolutions.com",
    summary: "Senior Software Engineer with 8+ years in Java enterprise development, distributed systems, and automated testing at scale. Deep expertise in code quality engineering — 90%+ test coverage, SonarQube integration, and performance optimization across production systems. Collaborated with ML and data science teams to integrate predictive models via APIs in regulated environments. Strong foundation in software architecture, debugging, and reliability patterns across Java, JavaScript, and TypeScript.",
    skills: [
      { label: "Languages", items: "Java, JavaScript, TypeScript, SQL, PL/SQL, Shell Script" },
      { label: "Frameworks", items: "Spring Boot, Spring MVC, Spring Security, Hibernate, JPA, Angular, React" },
      { label: "Testing & Quality", items: "JUnit, Mockito, SonarQube, Jacoco, Postman, Cucumber, Selenium" },
      { label: "Architecture", items: "Microservices, Event-Driven, REST APIs, GraphQL, System Design" },
      { label: "Databases", items: "Oracle, MySQL, PostgreSQL, MongoDB, Cassandra, DynamoDB" },
      { label: "Cloud & DevOps", items: "AWS, Azure, Docker, Kubernetes, Jenkins, Terraform, CI/CD" },
      { label: "Observability", items: "Prometheus, Grafana, ELK Stack, Splunk, OpenTelemetry" },
    ],
    coverLetter: {
      salutation: "Hi Vidhya,",
      body: [
        "I'm applying for the Senior Software Engineer – LLM Evaluation role at Giant Mind Solutions.",
        "With 8+ years of Java enterprise development, I bring deep expertise in code quality, automated verification, and software evaluation at scale. At Syngenta Crops, I maintained 90%+ code coverage across complex microservices using JUnit, Mockito, SonarQube, and Jacoco, and collaborated directly with data science teams to validate and integrate ML model outputs into production APIs. Defining what makes AI-generated code correct, efficient, and reliable is a natural extension of the engineering evaluation work I do today.",
        "I have strong proficiency in Java and JavaScript, working knowledge of TypeScript, and hands-on experience with Spring Boot, Angular, and React. I understand the full software development lifecycle — architecture through production monitoring — and can contribute to benchmarking and verification frameworks from day one.",
        "I would welcome the opportunity to discuss how my background fits the team's needs. Please find my CV attached.",
      ],
    },
  },
  {
    slug:    "brothers_tech",
    name:    "Brothers Tech Inc",
    role:    "Software Engineer",
    contact: "Niraj",
    email:   "niraj@brotherstechinc.com",
    summary: "Senior Full Stack Java Developer with 8+ years building scalable enterprise applications across agriculture, government, finance, and logistics sectors. Expertise in Spring Boot microservices, REST APIs, Angular, React, AWS, and Kubernetes. Consistent 90%+ test coverage. Currently on F-1 OPT — authorized to work in the US with no immediate sponsorship required.",
    skills: [
      { label: "Backend", items: "Java, Spring Boot, Spring MVC, Spring Security, Hibernate, JPA, Microservices, REST APIs" },
      { label: "Frontend", items: "Angular, React, TypeScript, JavaScript, RxJS, HTML5, CSS3, Bootstrap" },
      { label: "Databases", items: "Oracle, MySQL, PostgreSQL, MongoDB, Cassandra, DynamoDB, Kafka, RabbitMQ" },
      { label: "Cloud & DevOps", items: "AWS, Azure, GCP, Docker, Kubernetes, Terraform, Jenkins, GitHub Actions" },
      { label: "Observability", items: "Prometheus, Grafana, ELK Stack, Splunk, New Relic, OpenTelemetry" },
      { label: "Tools", items: "Git, Maven, Gradle, Jira, JUnit, Mockito, SonarQube, Postman, Agile/Scrum" },
    ],
    coverLetter: {
      salutation: "Hi Niraj,",
      body: [
        "I'm reaching out regarding the Software Engineer opening at Brothers Tech Inc.",
        "I'm a Senior Full Stack Java Developer with 8+ years of experience building enterprise applications using Spring Boot, Angular, React, AWS, and Kubernetes. I've worked across distributed, remote teams for the majority of my career — delivering high-availability systems in agriculture, government, finance, and logistics. I'm currently on F-1 OPT and authorized to work in the United States without immediate sponsorship.",
        "I'm open to learning more about the engagement model, the type of projects your team works on, and the client environment. Please find my CV attached for your review.",
      ],
    },
  },
  {
    slug:    "synergy_bc",
    name:    "Synergy BC",
    role:    "Senior Full Stack Java Developer",
    contact: "Annette",
    email:   "afraga@synergybc.com",
    summary: "Senior Full Stack Java Developer with 8+ years designing and delivering enterprise microservices on Spring Boot, Angular, and AWS. Built event-driven platforms with Kafka, fault-tolerant systems with Resilience4j, and real-time observability stacks with Prometheus and Grafana. Shipped a GraphQL API Gateway reducing request overhead by 30%, led AWS migrations improving data retrieval by 45%, and maintained 90%+ test coverage across all production systems. Deep experience in Docker, Kubernetes, Terraform, and zero-downtime Jenkins CI/CD pipelines.",
    skills: [
      { label: "Backend", items: "Java, Spring Boot, Spring MVC, Spring Security, Hibernate, JPA, Microservices, GraphQL, REST APIs" },
      { label: "Frontend", items: "Angular, React, TypeScript, JavaScript, RxJS, Angular Material, HTML5, CSS3, Bootstrap" },
      { label: "Messaging & Streaming", items: "Kafka, RabbitMQ, JMS, ActiveMQ, AWS SQS" },
      { label: "Databases", items: "Oracle, MySQL, PostgreSQL, MongoDB, Cassandra, DynamoDB, Redis" },
      { label: "Cloud & DevOps", items: "AWS (Lambda, EKS, S3, EC2, RDS, CloudFormation), Azure, GCP, Docker, Kubernetes, Terraform, Jenkins, GitHub Actions" },
      { label: "Observability", items: "Prometheus, Grafana, ELK Stack, OpenTelemetry, Jaeger, New Relic, Dynatrace, Splunk" },
      { label: "Tools", items: "Git, Maven, Gradle, Jira, JUnit, Mockito, SonarQube, Jacoco, Postman, Agile/Scrum" },
    ],
    coverLetter: {
      salutation: "Hi Annette,",
      body: [
        "I'm applying for the Senior Full Stack Java Developer role. My background is a direct match for what you're describing.",
        "Eight years building Spring Boot microservices at enterprise scale — most recently at Syngenta Crops, where I architected the Crop Analytics Platform on AWS EKS with Kafka event-driven pipelines, Prometheus/Grafana monitoring, and Resilience4j fault isolation. I shipped a GraphQL API Gateway that cut request overhead by 30%, led AWS RDS and S3 migrations that improved data retrieval by 45%, and maintained 90%+ test coverage across all production services. Jenkins and Terraform CI/CD automation enabled zero-downtime deployments throughout.",
        "Your nice-to-haves — GraphQL, Grafana/Prometheus, container orchestration — are things I use in production today. The full tech stack in your JD mirrors my current environment at Syngenta. I'm based in New Richmond, WI and targeting $140K–$165K W2. I'd welcome a call to discuss the role and the end client.",
      ],
    },
  },
  {
    slug:    "lorven_tech",
    name:    "Lorven Tech",
    role:    "Java Fullstack Developer",
    contact: "Gobinath",
    email:   "Gobinath@lorventech.com",
    summary: "Senior Full Stack Java Developer with 8+ years building Spring Boot microservices and Angular frontends at enterprise scale. Strong expertise in Java 8, Spring Data JPA, Hibernate, RxJS, TypeScript, OAuth2/JWT security, Docker, and CI/CD pipelines. Built responsive, reusable Angular UI components and scalable REST APIs across finance, agriculture, and government sectors. Experienced with MySQL, PostgreSQL, Oracle, MongoDB, and NoSQL systems in high-transaction production environments.",
    skills: [
      { label: "Backend", items: "Java 8, Spring Boot, Spring MVC, Spring Data JPA, Hibernate, Microservices, REST APIs, Spring Security, OAuth2, JWT" },
      { label: "Frontend", items: "Angular 8+, TypeScript, RxJS, HTML5, CSS3, SCSS, JavaScript, Bootstrap, Angular Material" },
      { label: "Databases", items: "MySQL, PostgreSQL, Oracle, MongoDB, Cassandra, DynamoDB, NoSQL" },
      { label: "Cloud & DevOps", items: "AWS, Azure, GCP, Docker, Kubernetes, Jenkins, GitHub Actions, Git, Maven, Gradle" },
      { label: "Tools & Methods", items: "Jira, JUnit, Mockito, SonarQube, Postman, Agile/Scrum, Code Reviews" },
    ],
    coverLetter: {
      salutation: "Hi Gobinath,",
      body: [
        "I'm applying for the Java Fullstack contract position. My technical background is a strong match for the role.",
        "I have 8+ years building Spring Boot microservices on the backend and Angular applications on the frontend. My Java experience covers Java 8 OOP, collections, multithreading, Spring Data JPA, Hibernate, and REST API design. On the frontend, I've built reusable Angular components with RxJS, TypeScript, and Angular Material, integrating them with backend APIs and handling OAuth2/JWT authentication. I've worked with MySQL, PostgreSQL, Oracle, and MongoDB in production, and I'm comfortable with Docker, CI/CD pipelines, and Git-based workflows.",
        "I'm based in New Richmond, WI and currently on F-1 OPT — authorized to work without immediate sponsorship. Could you share more about the engagement structure (W2 vs C2C) and whether any remote flexibility is available? Happy to connect at your convenience.",
      ],
    },
  },
  {
    slug:    "vsoft_consulting",
    name:    "V-Soft Consulting",
    role:    "Software Engineer",
    contact: "Hiring Team",
    email:   "sthakiuddin@vsoftconsulting.com",
    summary: "Full Stack Java Developer with 8+ years delivering production-grade applications using Java Spring Boot and Angular/React. Strong foundation in REST APIs, microservices, SQL and NoSQL databases, Docker, and CI/CD pipelines. Experienced across the full development lifecycle — from requirements analysis and architecture to deployment, monitoring, and maintenance. Consistent track record of clean, maintainable code with comprehensive test coverage.",
    skills: [
      { label: "Backend", items: "Java, Spring Boot, Spring Framework, Spring MVC, Hibernate, JPA, REST APIs, Microservices" },
      { label: "Frontend", items: "Angular, React, JavaScript, TypeScript, HTML5, CSS3, Bootstrap" },
      { label: "Databases", items: "MySQL, PostgreSQL, Oracle, MongoDB, NoSQL, SQL" },
      { label: "Cloud & DevOps", items: "AWS, Azure, Docker, Kubernetes, Jenkins, GitHub Actions, CI/CD, Git, Maven" },
      { label: "Tools", items: "JUnit, Mockito, SonarQube, Postman, Jira, Agile/Scrum" },
      { label: "Messaging", items: "Apache Kafka, RabbitMQ" },
    ],
    coverLetter: {
      salutation: "Dear Hiring Team,",
      body: [
        "I'm applying for the Software Engineer position for your Cincinnati client.",
        "I'm a Full Stack Java Developer with 8+ years of experience in Java Spring Boot backend development and Angular/React frontend engineering. I have hands-on experience with the full software development lifecycle — requirements analysis, system design, coding, testing, deployment, and production support. My background includes REST API development, microservices architecture, SQL and NoSQL databases, Docker containerization, and CI/CD pipeline automation.",
        "I'm currently on F-1 OPT and authorized to work in the United States. I wanted to confirm before proceeding — is there any remote or hybrid flexibility for this role, or is it strictly onsite in Cincinnati? I'm happy to discuss further either way.",
      ],
    },
  },
];

// ── Document builders ─────────────────────────────────────────────────────────

const FONTS = { body: "Calibri", heading: "Calibri" };
const SIZE  = { name: 36, sectionHead: 26, jobTitle: 24, body: 22, small: 20 };

function hr() {
  return new Paragraph({
    border: { bottom: { color: "2E5090", space: 1, style: BorderStyle.SINGLE, size: 8 } },
    spacing: { after: 100 },
  });
}

function sectionHeader(text) {
  return new Paragraph({
    children: [new TextRun({ text: text.toUpperCase(), bold: true, size: SIZE.sectionHead, font: FONTS.heading, color: "2E5090" })],
    spacing: { before: 240, after: 60 },
  });
}

function bullet(text) {
  return new Paragraph({
    children: [new TextRun({ text, size: SIZE.body, font: FONTS.body })],
    bullet: { level: 0 },
    spacing: { after: 40 },
  });
}

function buildCV(company) {
  const children = [];

  // Header
  children.push(
    new Paragraph({
      children: [new TextRun({ text: C.name, bold: true, size: SIZE.name, font: FONTS.heading, color: "1A1A2E" })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [
        new TextRun({ text: `${C.location}  |  ${C.phone}  |  ${C.email}  |  ${C.linkedin}`, size: SIZE.small, font: FONTS.body, color: "555555" }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
    }),
    hr(),
  );

  // Summary
  children.push(
    sectionHeader("Professional Summary"),
    new Paragraph({ children: [new TextRun({ text: company.summary, size: SIZE.body, font: FONTS.body })], spacing: { after: 120 } }),
    hr(),
  );

  // Experience
  children.push(sectionHeader("Work Experience"));

  for (const job of EXPERIENCE) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: job.company, bold: true, size: SIZE.body + 2, font: FONTS.heading }),
          new TextRun({ text: `  —  ${job.location}`, size: SIZE.body, font: FONTS.body, color: "555555" }),
        ],
        spacing: { before: 160, after: 20 },
      }),
      new Paragraph({
        children: [
          new TextRun({ text: job.title, bold: true, size: SIZE.body, font: FONTS.body }),
          new TextRun({ text: `   ${job.dates}`, size: SIZE.body, font: FONTS.body, color: "777777" }),
        ],
        spacing: { after: 60 },
      }),
      ...job.bullets.map(b => bullet(b)),
    );
  }

  children.push(hr());

  // Technical Skills
  children.push(sectionHeader("Technical Skills"));
  for (const skill of company.skills) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${skill.label}: `, bold: true, size: SIZE.body, font: FONTS.body }),
          new TextRun({ text: skill.items, size: SIZE.body, font: FONTS.body }),
        ],
        spacing: { after: 60 },
      }),
    );
  }

  children.push(hr());

  // Education
  children.push(sectionHeader("Education"));
  for (const edu of EDUCATION) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: edu.degree, bold: true, size: SIZE.body, font: FONTS.body }),
          new TextRun({ text: `  —  ${edu.school}, ${edu.location}  (${edu.date})`, size: SIZE.body, font: FONTS.body, color: "555555" }),
        ],
        spacing: { after: 80 },
      }),
    );
  }

  return new Document({
    sections: [{ properties: {}, children }],
    styles: {
      default: {
        document: {
          run: { font: FONTS.body, size: SIZE.body },
        },
      },
    },
  });
}

function buildCoverLetter(company) {
  const { salutation, body } = company.coverLetter;
  const children = [];

  // Header
  children.push(
    new Paragraph({
      children: [new TextRun({ text: C.name, bold: true, size: SIZE.name, font: FONTS.heading, color: "1A1A2E" })],
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [new TextRun({ text: `${C.email}  |  ${C.phone}  |  ${C.location}`, size: SIZE.small, font: FONTS.body, color: "555555" })],
      spacing: { after: 60 },
    }),
    hr(),
    // Date
    new Paragraph({
      children: [new TextRun({ text: "April 14, 2026", size: SIZE.body, font: FONTS.body })],
      spacing: { before: 200, after: 200 },
    }),
    // Recipient
    new Paragraph({
      children: [new TextRun({ text: company.email, size: SIZE.body, font: FONTS.body })],
      spacing: { after: 200 },
    }),
    // Subject line
    new Paragraph({
      children: [new TextRun({ text: `Re: ${company.role}`, bold: true, size: SIZE.body, font: FONTS.body })],
      spacing: { after: 200 },
    }),
    // Salutation
    new Paragraph({
      children: [new TextRun({ text: salutation, size: SIZE.body, font: FONTS.body })],
      spacing: { after: 160 },
    }),
  );

  // Body paragraphs
  for (const para of body) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: para, size: SIZE.body, font: FONTS.body })],
        spacing: { after: 200 },
      }),
    );
  }

  // Closing
  children.push(
    new Paragraph({
      children: [new TextRun({ text: "Sincerely,", size: SIZE.body, font: FONTS.body })],
      spacing: { before: 200, after: 300 },
    }),
    new Paragraph({
      children: [new TextRun({ text: C.name, bold: true, size: SIZE.body, font: FONTS.body })],
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [new TextRun({ text: `Phone: (870) 219-4461`, size: SIZE.body, font: FONTS.body })],
    }),
  );

  return new Document({
    sections: [{ properties: {}, children }],
    styles: {
      default: {
        document: { run: { font: FONTS.body, size: SIZE.body } },
      },
    },
  });
}

// ── Main ─────────────────────────────────────────────────────────────────────

const BASE = "./apply";
mkdirSync(BASE, { recursive: true });

for (const company of COMPANIES) {
  const dir = join(BASE, company.slug);
  mkdirSync(dir, { recursive: true });

  // CV
  const cvDoc = buildCV(company);
  const cvBuf = await Packer.toBuffer(cvDoc);
  writeFileSync(join(dir, `Milan_Budhathoki_CV_${company.slug}.docx`), cvBuf);
  console.log(`✅ CV:    apply/${company.slug}/Milan_Budhathoki_CV_${company.slug}.docx`);

  // Cover Letter
  const clDoc = buildCoverLetter(company);
  const clBuf = await Packer.toBuffer(clDoc);
  writeFileSync(join(dir, `milan_cover_letter_${company.slug}.docx`), clBuf);
  console.log(`✅ Cover: apply/${company.slug}/milan_cover_letter_${company.slug}.docx`);
}

console.log("\nAll documents generated.");
