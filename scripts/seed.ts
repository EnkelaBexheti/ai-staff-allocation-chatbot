import "dotenv/config";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });   // ← loads .env.local specifically


import { Pool } from "pg";
import OpenAI from "openai";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: true,
});

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function embed(text: string) {
  const res = await openai.embeddings.create({ model: "text-embedding-3-small", input: text });
  return `[${res.data[0].embedding.join(",")}]`;
}

async function seed() {
  const client = await pool.connect();

  // Enable pgvector
  await client.query(`CREATE EXTENSION IF NOT EXISTS vector`);

  // Seed staff
  const staffData = [
    { full_name: "Ana Berisha", email: "ana@university.edu", sector: "HR", cv_text: "10 years experience in HR. Expert in employment law, staff contracts, HRIS systems. Fluent in Albanian and Macedonian.", skills: ["Employment Law", "Staff Contracts", "HRIS", "Onboarding"], systems_known: ["HRIS", "Oracle HR"], languages: ["Albanian", "Macedonian"], experience_years: 10 },
    { full_name: "Besnik Hoxha", email: "besnik@university.edu", sector: "Finance", cv_text: "8 years in finance and budgeting. Knowledge of public financial regulations. Uses Oracle ERP and SAP.", skills: ["Budgeting", "Financial Reporting", "Audit", "Procurement"], systems_known: ["Oracle ERP", "SAP"], languages: ["Albanian", "Macedonian"], experience_years: 8 },
    { full_name: "Drita Krasniqi", email: "drita@university.edu", sector: "Academic Planning", cv_text: "Specialist in academic accreditation and study programme planning. Expert in HEAK regulations.", skills: ["Accreditation", "Curriculum Design", "Quality Assurance", "Academic Law"], systems_known: ["AKIS", "E-Student"], languages: ["Albanian"], experience_years: 6 },
    { full_name: "Marko Stojanovski", email: "marko@university.edu", sector: "Archive", cv_text: "Document management expert. 7 years handling institutional archive and record management. Familiar with national archive laws.", skills: ["Document Management", "Archive Law", "Records Management", "Digitization"], systems_known: ["eArchive", "DMS"], languages: ["Macedonian", "Albanian"], experience_years: 7 },
    { full_name: "Elena Dimitrova", email: "elena@university.edu", sector: "QA", cv_text: "Quality assurance officer with deep knowledge of ISO standards and university accreditation processes.", skills: ["ISO 9001", "Internal Audit", "QA Procedures", "Reporting"], systems_known: ["QMS", "SharePoint"], languages: ["Macedonian", "English"], experience_years: 5 },
    { full_name: "Faton Osmani", email: "faton@university.edu", sector: "Scheduling", cv_text: "Timetabling specialist. Manages course scheduling and room allocation for 4000+ students.", skills: ["Timetabling", "Resource Allocation", "Conflict Resolution"], systems_known: ["Asc Timetables", "E-Student"], languages: ["Albanian", "Macedonian"], experience_years: 4 },
  ];

  for (const s of staffData) {
    const res = await client.query(
      `INSERT INTO staff (full_name, email, sector, cv_text, skills, systems_known, languages, experience_years, is_available)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true)
       ON CONFLICT (email) DO NOTHING RETURNING id`,
      [s.full_name, s.email, s.sector, s.cv_text, s.skills, s.systems_known, s.languages, s.experience_years]
    );
    if (res.rows.length > 0) {
      const staffId = res.rows[0].id;
      const embedding = await embed(s.cv_text);
      await client.query(
        `INSERT INTO staff_embeddings (staff_id, embedding) VALUES ($1, $2::vector)
         ON CONFLICT DO NOTHING`,
        [staffId, embedding]
      );
      console.log(`✅ Seeded staff: ${s.full_name}`);
    }
  }

  // Seed documents
  const docs = [
    { title: "Law on Higher Education - Republic of North Macedonia", content: "The Law on Higher Education regulates the establishment, organization, and operation of higher education institutions. Administrative staff must be allocated based on qualifications, experience, and institutional needs. Staff substitution must follow legal procedures including written authorization.", category: "National Law", sector: "HR", language: "Macedonian" },
    { title: "University Statute - HR Procedures", content: "Administrative staff in the HR sector must have knowledge of labor law, collective agreements, and internal employment regulations. Substitution requires minimum 3 years experience in HR administration.", category: "University Statute", sector: "HR", language: "Albanian" },
    { title: "Financial Regulations - Public Higher Education", content: "Financial administration staff must be certified in public finance management. Budgeting tasks require knowledge of the Law on Public Procurement and annual budget planning procedures.", category: "National Law", sector: "Finance", language: "Macedonian" },
    { title: "Academic Accreditation Procedures", content: "Study programme accreditation requires staff with expertise in national qualifications framework, ECTS credit system, and HEAK evaluation criteria.", category: "Internal Rule", sector: "Academic Planning", language: "Albanian" },
    { title: "Archive Law - Document Retention Policy", content: "All institutional documents must be managed according to the national archive law. Staff handling archives must be trained in document classification, retention schedules, and digital preservation.", category: "National Law", sector: "Archive", language: "Macedonian" },
    { title: "Quality Assurance Internal Procedures", content: "QA office staff must conduct internal audits, prepare accreditation reports, and ensure compliance with ISO 9001 and national higher education quality standards.", category: "Internal Rule", sector: "QA", language: "English" },
  ];

  for (const doc of docs) {
    const embedding = await embed(`${doc.title}. ${doc.content}`);
    await client.query(
      `INSERT INTO documents (title, content, language, category, sector, embedding)
       VALUES ($1,$2,$3,$4,$5,$6::vector)`,
      [doc.title, doc.content, doc.language, doc.category, doc.sector, embedding]
    );
    console.log(`✅ Seeded document: ${doc.title}`);
  }

  // Seed tasks
  await client.query(`
    INSERT INTO tasks (title, description, sector, required_skills, required_systems, urgency, status) VALUES
    ('Process New Staff Contracts', 'Prepare and process employment contracts for 3 new academic staff joining next semester.', 'HR', ARRAY['Employment Law','Staff Contracts'], ARRAY['HRIS'], 'urgent', 'open'),
    ('Prepare Annual Budget Report', 'Compile and submit the annual departmental budget report to the Ministry of Education.', 'Finance', ARRAY['Budgeting','Financial Reporting'], ARRAY['Oracle ERP'], 'normal', 'open'),
    ('Submit Accreditation Documents', 'Prepare documentation for the re-accreditation of the Computer Science study programme.', 'Academic Planning', ARRAY['Accreditation','Academic Law'], ARRAY['AKIS'], 'urgent', 'open'),
    ('Archive Faculty Documents', 'Scan and digitize faculty meeting minutes from 2020–2024 into the archive system.', 'Archive', ARRAY['Document Management','Digitization'], ARRAY['eArchive'], 'low', 'open'),
    ('Conduct QA Internal Audit', 'Perform the semi-annual internal quality audit for 3 departments.', 'QA', ARRAY['ISO 9001','Internal Audit'], ARRAY['QMS'], 'normal', 'open')
  `);
  console.log("✅ Seeded tasks");

  client.release();
  await pool.end();
  console.log("\n🎉 Database seeded successfully!");
}

seed().catch(console.error);
