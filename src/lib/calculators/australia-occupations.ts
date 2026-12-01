import type { AuOccupation } from "./australia-points";

/**
 * STARTER occupation table — common TEG occupations only, not the full 674-row list.
 * Replace with the complete Home Affairs list (ANZSCO code, title, list, assessing authority)
 * and re-check every row whenever the skilled occupation lists change.
 * Lists: MLTSSL → 189, 190, 491, 491 Family · STSOL → 190, 491 · ROL → 491 · none → no badges.
 */
export const AU_OCCUPATIONS: AuOccupation[] = [
  /* ICT */
  { code: "261111", title: "ICT Business Analyst", list: "MLTSSL", authority: "ACS" },
  { code: "261112", title: "Systems Analyst", list: "MLTSSL", authority: "ACS" },
  { code: "261211", title: "Multimedia Specialist", list: "MLTSSL", authority: "ACS" },
  { code: "261311", title: "Analyst Programmer", list: "MLTSSL", authority: "ACS" },
  { code: "261312", title: "Developer Programmer", list: "MLTSSL", authority: "ACS" },
  { code: "261313", title: "Software Engineer", list: "MLTSSL", authority: "ACS" },
  { code: "262112", title: "ICT Security Specialist", list: "MLTSSL", authority: "ACS" },
  { code: "263111", title: "Computer Network and Systems Engineer", list: "MLTSSL", authority: "ACS" },
  /* Accounting & business */
  { code: "221111", title: "Accountant (General)", list: "MLTSSL", authority: "CPAA / CA ANZ / IPA" },
  { code: "221112", title: "Management Accountant", list: "MLTSSL", authority: "CPAA / CA ANZ / IPA" },
  { code: "221113", title: "Taxation Accountant", list: "MLTSSL", authority: "CPAA / CA ANZ / IPA" },
  { code: "221213", title: "External Auditor", list: "MLTSSL", authority: "CPAA / CA ANZ / IPA" },
  { code: "224113", title: "Statistician", list: "MLTSSL", authority: "VETASSESS" },
  { code: "224711", title: "Management Consultant", list: "MLTSSL", authority: "VETASSESS" },
  { code: "131112", title: "Sales and Marketing Manager", list: "STSOL", authority: "AIM" },
  { code: "132211", title: "Finance Manager", list: "STSOL", authority: "CPAA / CA ANZ / IPA" },
  { code: "141111", title: "Cafe or Restaurant Manager", list: "STSOL", authority: "VETASSESS" },
  { code: "141311", title: "Hotel or Motel Manager", list: "STSOL", authority: "VETASSESS" },
  { code: "149212", title: "Customer Service Manager", list: "STSOL", authority: "VETASSESS" },
  { code: "225113", title: "Marketing Specialist", list: "STSOL", authority: "VETASSESS" },
  /* Engineering & architecture */
  { code: "232111", title: "Architect", list: "MLTSSL", authority: "AACA" },
  { code: "233111", title: "Chemical Engineer", list: "MLTSSL", authority: "Engineers Australia" },
  { code: "233211", title: "Civil Engineer", list: "MLTSSL", authority: "Engineers Australia" },
  { code: "233311", title: "Electrical Engineer", list: "MLTSSL", authority: "Engineers Australia" },
  { code: "233512", title: "Mechanical Engineer", list: "MLTSSL", authority: "Engineers Australia" },
  { code: "233914", title: "Engineering Technologist", list: "MLTSSL", authority: "Engineers Australia" },
  /* Health */
  { code: "234711", title: "Veterinarian", list: "MLTSSL", authority: "AVBC" },
  { code: "251211", title: "Medical Diagnostic Radiographer", list: "MLTSSL", authority: "ASMIRT" },
  { code: "252411", title: "Occupational Therapist", list: "MLTSSL", authority: "OTC" },
  { code: "252511", title: "Physiotherapist", list: "MLTSSL", authority: "APC" },
  { code: "253111", title: "General Practitioner", list: "MLTSSL", authority: "Medical Board of Australia" },
  { code: "254412", title: "Registered Nurse (Aged Care)", list: "MLTSSL", authority: "ANMAC" },
  { code: "254418", title: "Registered Nurse (Medical)", list: "MLTSSL", authority: "ANMAC" },
  { code: "254499", title: "Registered Nurses nec", list: "MLTSSL", authority: "ANMAC" },
  /* Education & community */
  { code: "241111", title: "Early Childhood (Pre-primary School) Teacher", list: "MLTSSL", authority: "AITSL" },
  { code: "241411", title: "Secondary School Teacher", list: "MLTSSL", authority: "AITSL" },
  { code: "272511", title: "Social Worker", list: "MLTSSL", authority: "AASW" },
  /* Trades */
  { code: "321211", title: "Motor Mechanic (General)", list: "MLTSSL", authority: "TRA" },
  { code: "322311", title: "Metal Fabricator", list: "MLTSSL", authority: "TRA" },
  { code: "331212", title: "Carpenter", list: "MLTSSL", authority: "TRA" },
  { code: "334111", title: "Plumber (General)", list: "MLTSSL", authority: "TRA" },
  { code: "341111", title: "Electrician (General)", list: "MLTSSL", authority: "TRA" },
  { code: "351311", title: "Chef", list: "MLTSSL", authority: "TRA" },
  /* Not on a points-tested list */
  { code: "211111", title: "Actor", list: "none" },
];
