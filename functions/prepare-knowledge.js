const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const files = [
  "data/theorists/datatheoristspiaget.js",
  "data/theorists/vygotsky.js",
  "data/theorists/horowitz.js",
  "data/theorists/attachment.js",
  "data/topics/play.js",
  "data/topics/motor.js",
  "data/topics/environment.js",
  "data/topics/routines.js",
  "data/knowledge/education_terms.js",
];

function buildKnowledge() {
  const context = vm.createContext({ window: {} });
  for (const file of files) {
    const source = fs.readFileSync(path.join(root, file), "utf8");
    vm.runInContext(source, context, { filename: file, timeout: 1000 });
  }
  const data = context.window.VIDASS_DATA;
  const theorists = {};
  for (const id of ["piaget", "vygotsky", "horowitz", "attachment"]) {
    const entry = data.theorists[id];
    if (!entry || !Array.isArray(entry.coreConcepts)) {
      throw new Error(`Missing theorist knowledge: ${id}`);
    }
    theorists[id] = {
      name: entry.name,
      domain: entry.domain,
      coreConcepts: entry.coreConcepts,
      ageRelevance: entry.ageRelevance,
      source: entry.source || null,
    };
  }
  const topics = {};
  for (const id of ["play", "motor", "environment", "routines"]) {
    const entry = data.topics[id];
    if (!entry || !Array.isArray(entry.learning) || !Array.isArray(entry.bibliography)) {
      throw new Error(`Missing topic knowledge: ${id}`);
    }
    topics[id] = {
      title: entry.title,
      learning: entry.learning,
      mixedAge: entry.mixedAge,
      bibliography: entry.bibliography.filter((source) => !source.startsWith("[נדרש אימות")),
    };
  }
  const education = data.knowledge.educationTerms;
  if (!education || !education.ageGuidance || !education.terms) {
    throw new Error("Missing educational terms");
  }
  return {
    theorists,
    topics,
    ageGuidance: education.ageGuidance,
    developmentalNote: education.developmentalNote,
    terms: education.terms,
  };
}

if (require.main === module) {
  const output = path.join(__dirname, "generated");
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(
    path.join(output, "knowledge.json"),
    JSON.stringify(buildKnowledge(), null, 2) + "\n",
    "utf8"
  );
  console.log("Prepared local educational knowledge for Firebase.");
}

module.exports = { buildKnowledge };
