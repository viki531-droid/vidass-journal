const test = require("node:test");
const assert = require("node:assert/strict");
const { buildKnowledge } = require("../prepare-knowledge");

test("knowledge includes local researchers, topic guidance and verified references", () => {
  const knowledge = buildKnowledge();
  assert.equal(knowledge.theorists.horowitz.name, "פרופ' ציפי הורוביץ־קראוס");
  assert.match(knowledge.theorists.horowitz.source, /technion\.ac\.il/);
  assert.ok(knowledge.theorists.vygotsky.coreConcepts.length);
  for (const id of ["play", "motor", "environment", "routines"]) {
    assert.ok(knowledge.topics[id].learning.length, id);
    assert.ok(knowledge.topics[id].bibliography.length, id);
    assert.ok(knowledge.topics[id].bibliography.every((source) => !source.startsWith("[נדרש אימות")));
  }
  assert.ok(knowledge.ageGuidance.mixed);
  assert.ok(knowledge.terms["קורגולציה"]);
});
