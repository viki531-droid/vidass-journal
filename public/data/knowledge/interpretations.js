window.VIDASS_DATA = window.VIDASS_DATA || {};
window.VIDASS_DATA.knowledge = window.VIDASS_DATA.knowledge || {};

window.VIDASS_DATA.knowledge.interpretations = {
  id: "interpretations",
  name: "מילון פירושים ובחירת ניסוח",
  terms: [
    { term: "אלים", type: "שיפוטי", factual: "תיאור פעולה פיזית", alternative: "תארי את הפעולה שנראתה ואת מי או מה שהיה בסביבה." },
    { term: "מבולגן", type: "שיפוטי", factual: "תיאור מצב מרחב", alternative: "צייני אילו חפצים היו במרחב והיכן נמצאו." },
    { term: "מקסים", type: "שיפוטי", factual: "עובדה נצפית", alternative: "תארי מי השתתף ומה עשה בפועל." },
    { term: "לא חברתי", type: "שיפוטי", factual: "קשרים עם עמיתים", alternative: "תארי את פעולות הילד והעמיתים ללא תווית." },
    { term: "איטי", type: "השוואתי", factual: "משך או סדר פעולות", alternative: "צייני רצף פעולות ומשך, אם נמדד." },
    { term: "תמיד", type: "הכללה", factual: "אירוע אחד או פרק זמן מוגדר", alternative: "צייני את האירוע ואת מספר הפעמים שנצפו, אם תועדו." },
    { term: "לא יודע", type: "הנחה", factual: "תגובה ללא ידע קליני", alternative: "תארי מה נשאל ומה הילד עשה או אמר בתגובה." }
  ],
  order: ["עובדה", "הקשר", "תנועה/שפה", "תגובה", "מסגרת הבאה"],
  factualRule: "יש להפריד פירוש מתיעוד עובדתי ולבסס אותו על תצפיות, בלי להוסיף פרטים שלא נצפו."
};
