/* Job library: every job gets an answer.
   1. Jobs the Future of Jobs Report 2027 names  -> the report's own figure.
   2. Jobs in the library below                  -> an estimate from similar work (labelled).
   3. Anything else                              -> Gemini (labelled), or one tap on "what do you mostly do?".
   To add a job: put it in a family list under "a" (arriving) or "d" (departing). */
window.JOBS = (function () {
  "use strict";

  /* ---------- 1. named in the report: [name, % change, million jobs, direction, why, skill, other names] ---------- */
  const TECH = "Technology is behind most of the growth", GEN = "Generative AI is lifting demand", DOWN = "Generative AI is the biggest driver of the drop";
  const S_AI = "AI literacy", S_AN = "Analytical thinking", S_CARE = "Curiosity and lifelong learning", S_FLEX = "Flexibility and resilience";
  const REPORT = [
    ["Security management specialist", 44, null, "a", GEN, S_AI, "security manager, security management specialist"],
    ["Process automation specialist", 43, null, "a", TECH, S_AI, "automation specialist, rpa developer, process automation engineer"],
    ["AI and machine learning specialist", 38, null, "a", TECH, S_AN, "ai engineer, machine learning engineer, ml engineer, ai specialist, ai ml engineer, ai developer"],
    ["Internet of Things specialist", 35, null, "a", GEN, S_AI, "iot engineer, iot specialist, iot developer"],
    ["Data warehousing specialist", 35, null, "a", "Demand for data work is rising", S_AI, "data warehouse engineer, data warehouse specialist"],
    ["Information security analyst", 34, null, "a", TECH, S_AI, "cybersecurity analyst, cyber security analyst, security analyst, information security analyst, cyber security engineer, ethical hacker, penetration tester"],
    ["Mathematician, actuary or statistician", 33, null, "a", "Demand for technical roles is rising", S_AI, "actuary, statistician, mathematician"],
    ["Nurse", 33, 8, "a", "Ageing and growing populations need care", S_AI, "nurse, registered nurse, staff nurse, nursing, icu nurse, pediatric nurse"],
    ["Full stack engineer", 32, null, "a", "Demand for people who can build a whole product", S_AI, "full stack developer, full stack engineer, fullstack developer"],
    ["Big data specialist", 31, null, "a", TECH, S_AN, "big data engineer, big data specialist"],
    ["Broadcasting technician", 29, null, "a", "Demand for technical roles is rising", S_AI, "broadcast technician, broadcasting technician, broadcast engineer"],
    ["Data analyst or scientist", 25, null, "a", "Demand for data work is rising", S_AI, "data analyst, data scientist"],
    ["Environmental engineer", null, null, "a", "The energy transition", S_AI, "environmental engineer"],
    ["Solar energy engineer or installer", null, null, "a", "New energy technology", S_AI, "solar engineer, solar installer, solar panel installer, solar technician"],
    ["Electric or autonomous vehicle specialist", null, null, "a", "The energy transition", S_AI, "ev engineer, ev technician, electric vehicle engineer, autonomous vehicle engineer"],
    ["Farm worker", null, 12, "a", "The world needs more food", S_FLEX, "farmer, farm worker, farm labourer, agricultural worker, farm hand"],
    ["Construction trades worker", null, 10, "a", "Industrial policy and building work", S_FLEX, "construction worker, mason, bricklayer, carpenter, builder"],
    ["Gardener or nursery worker", null, 8, "a", "More land-based work", S_FLEX, "gardener, nursery worker, horticulturist, mali"],
    ["Food and beverage server", null, 7, "a", "Population changes raise demand", S_FLEX, "waiter, waitress, server, bartender, barista"],
    ["Social work or counselling professional", null, 5, "a", "Ageing populations need support", S_AI, "social worker, counsellor, counselor"],
    ["Health technologist or technician", null, 4, "a", "Demand for health care is rising", S_AI, "lab technician, medical technician, radiographer, laboratory technician"],
    ["Personal care worker", null, 4, "a", "Demand for care is rising", S_CARE, "caregiver, care worker, carer, care assistant"],
    ["Food processing worker", null, 4, "a", "The world needs more food", S_FLEX, "food processing worker, butcher, baker"],
    ["Fishing and hunting worker", null, 3, "a", "The world needs more food", S_FLEX, "fisherman, fisher, fishing worker"],
    ["Primary school or early childhood teacher", null, 2, "a", "Demand for care and teaching", S_AI, "primary teacher, primary school teacher, kindergarten teacher, preschool teacher, nursery teacher"],
    ["Postal worker", -30, null, "d", DOWN, S_AI, "postal worker, postman, mail carrier, mailman, postal clerk"],
    ["Data entry clerk", -26, null, "d", DOWN, S_AI, "data entry clerk, data entry operator, data entry, typist"],
    ["Stock-keeping clerk", -25, -5, "d", "Generative AI, automation and weak economies", S_AI, "stock clerk, stock keeper, inventory clerk, store keeper"],
    ["Web developer", -22, null, "d", DOWN, S_AI, "web developer, front end developer, frontend developer"],
    ["Software tester", -16, null, "d", DOWN, S_AN, "software tester, qa tester, qa engineer, quality assurance tester, manual tester"],
    ["Cashier", -16, -11, "d", "AI, automation and digital payments", S_FLEX, "cashier, checkout operator, till operator, billing clerk"],
    ["Telemarketer", -14, null, "d", DOWN, S_FLEX, "telemarketer, telecaller, tele sales"],
    ["Administrative assistant", null, -5, "d", DOWN, S_AI, "admin assistant, administrative assistant, office assistant"],
    ["Accounting, bookkeeping or payroll clerk", null, null, "d", DOWN, S_AI, "bookkeeper, payroll clerk, accounts clerk, accounting clerk"],
    ["Bank teller", null, null, "d", DOWN, S_AI, "bank teller, bank clerk, teller"],
    ["Legal secretary", null, null, "d", DOWN, S_AI, "legal secretary"],
    ["Customer service worker", null, null, "d", DOWN, S_FLEX, "customer service representative, customer service executive, customer support executive, customer care executive, call centre agent, call center agent, bpo executive, customer service"],
    ["Executive assistant", null, null, "d", DOWN, S_AI, "executive assistant, personal assistant, secretary"],
    ["Handicraft worker", null, null, "d", DOWN, S_FLEX, "handicraft worker, artisan, weaver, potter"],
    ["Door-to-door seller or street vendor", null, null, "d", DOWN, S_FLEX, "street vendor, door to door salesman, hawker, vegetable vendor, fruit vendor, fruit seller, vegetable seller"]
  ];

  /* ---------- 2. estimates by family: why it arrives (wa), why it departs (wd), skill ---------- */
  const F = {
    tech: { wa: "Digital work is still expanding", wd: "AI tools now do much of this routine work", skill: S_AI,
      a: "software engineer, software developer, programmer, coder, backend developer, app developer, mobile developer, android developer, ios developer, game developer, cloud engineer, cloud architect, devops engineer, site reliability engineer, solutions architect, software architect, database administrator, network engineer, network administrator, system administrator, it manager, it consultant, it support specialist, blockchain developer, embedded engineer, ar vr developer, robotics engineer, prompt engineer, ai trainer, ai researcher, computer scientist, firmware engineer, platform engineer, computer engineer",
      d: "computer operator, it helpdesk operator, website content uploader, data processor, computer typist" },
    data: { wa: "Organisations need people who can read data", wd: "Routine reporting is being automated", skill: S_AN,
      a: "business intelligence analyst, business analyst, data engineer, data architect, research analyst, quantitative analyst, operations research analyst, gis analyst, bioinformatician",
      d: "survey interviewer, coding clerk, statistical clerk, records clerk, report clerk" },
    health: { wa: "Ageing and growing populations need care", wd: "Software is taking over routine parts of the work", skill: S_AI,
      a: "doctor, physician, surgeon, general practitioner, dentist, pharmacist, physiotherapist, occupational therapist, speech therapist, psychologist, psychiatrist, therapist, mental health counsellor, midwife, paramedic, ambulance driver, emergency medical technician, optometrist, optician, dietitian, nutritionist, veterinarian, vet, veterinary nurse, radiologist, anaesthetist, cardiologist, dermatologist, pediatrician, gynaecologist, neurologist, orthopaedic surgeon, pathologist, dental hygienist, dental assistant, sonographer, audiologist, chiropractor, ayurvedic doctor, homeopath, health worker, community health worker, hospital administrator, nursing assistant, orderly, ward boy, phlebotomist, medical officer, asha worker, public health specialist, medical laboratory scientist",
      d: "medical transcriptionist, medical records clerk, medical coder, medical billing clerk, hospital receptionist" },
    care: { wa: "Demand for care is rising", wd: "This task is being automated", skill: S_CARE,
      a: "nanny, babysitter, childcare worker, elderly care worker, home care aide, domestic worker, maid, housekeeper, cook at home, disability support worker, foster carer, youth worker, ngo worker, community worker, anganwadi worker, anganwadi teacher", d: "" },
    education: { wa: "Populations and reskilling both need teachers", wd: "Online tools are replacing parts of this work", skill: S_AI,
      a: "teacher, high school teacher, secondary school teacher, middle school teacher, professor, assistant professor, lecturer, university teacher, tutor, private tutor, special education teacher, principal, headmaster, dean, trainer, corporate trainer, instructor, driving instructor, music teacher, dance teacher, art teacher, language teacher, maths teacher, science teacher, english teacher, teaching assistant, education consultant, instructional designer, curriculum developer, school counsellor, academic coordinator",
      d: "school clerk, exam invigilator" },
    build: { wa: "Homes, roads and energy projects still need hands", wd: "Machines are replacing parts of this work", skill: S_FLEX,
      a: "electrician, plumber, welder, painter, house painter, roofer, glazier, tiler, plasterer, labour, pipefitter, fitter, construction manager, site engineer, site supervisor, civil engineer, architect, quantity surveyor, surveyor, urban planner, town planner, interior designer, crane operator, excavator operator, heavy equipment operator, road worker, labourer, construction labourer, scaffolder, steel fixer, elevator technician, lift mechanic, hvac technician, ac technician, contractor, draftsman, civil draughtsman, landscape architect",
      d: "cad tracer" },
    repair: { wa: "Equipment still needs people to fix it", wd: "Demand for this kind of repair is shrinking", skill: S_AI,
      a: "mechanic, auto mechanic, car mechanic, motorcycle mechanic, bike mechanic, aircraft mechanic, maintenance technician, maintenance engineer, field service technician, appliance repair technician, mobile repair technician, computer repair technician, electronics technician, telecom technician, cable installer, fibre technician, industrial mechanic, millwright, locksmith, handyman",
      d: "watch repairer, shoe repairer, cobbler, meter reader, tv repairer" },
    science: { wa: "Research and engineering demand is rising", wd: "Routine lab and analysis work is being automated", skill: S_AN,
      a: "scientist, researcher, physicist, chemist, biologist, microbiologist, biotechnologist, geneticist, geologist, astronomer, astrophysicist, astronaut, ecologist, environmental scientist, climate scientist, meteorologist, oceanographer, materials scientist, research scientist, phd student researcher, research assistant, engineer, mechanical engineer, electrical engineer, electronics engineer, chemical engineer, aerospace engineer, aeronautical engineer, automobile engineer, automotive engineer, biomedical engineer, industrial engineer, production engineer, manufacturing engineer, petroleum engineer, mining engineer, nuclear engineer, agricultural engineer, marine engineer, metallurgical engineer, instrumentation engineer, mechatronics engineer, design engineer, quality engineer, safety engineer, renewable energy engineer, sustainability specialist, sustainability manager, forensic scientist, food technologist, economist, sociologist, anthropologist, historian, political scientist, geographer",
      d: "" },
    factory: { wa: "Demand for this kind of production is rising", wd: "Factory automation is taking over repeat tasks", skill: S_AI,
      a: "battery technician, semiconductor technician, wind turbine technician, plant manager, factory manager, production manager, production supervisor, cnc programmer, tool and die maker",
      d: "factory worker, assembly line worker, assembler, machine operator, packer, packaging worker, production worker, textile worker, garment worker, sewing machine operator, spinning operator, printer, printing press operator, bookbinder, quality inspector, quality checker, cnc operator, lathe operator, machinist, foundry worker, furnace operator, paint sprayer, shoemaker, tailor, dressmaker, upholsterer, jeweller, goldsmith, mill worker, sorter, grader" },
    transport: { wa: "Goods and people still need moving", wd: "Apps and automation are replacing this task", skill: S_FLEX,
      a: "driver, truck driver, lorry driver, bus driver, taxi driver, cab driver, uber driver, auto driver, rickshaw driver, chauffeur, delivery driver, delivery boy, delivery partner, courier, rider, train driver, loco pilot, metro driver, pilot, airline pilot, co pilot, flight attendant, cabin crew, air hostess, air traffic controller, ship captain, sailor, seafarer, merchant navy officer, logistics manager, supply chain manager, supply chain analyst, fleet manager, forklift operator, dock worker, mover, packer and mover, ground staff, drone pilot, traffic police, warehouse worker, warehouse manager, procurement manager",
      d: "ticket clerk, ticket seller, ticket collector, ticket checker, toll collector, parking attendant, petrol pump attendant, gas station attendant, lift operator, conductor, bus conductor, transport clerk, dispatch clerk, shipping clerk" },
    farm: { wa: "The world needs more food and land care", wd: "Machines are replacing this task", skill: S_FLEX,
      a: "agronomist, agricultural scientist, agricultural officer, dairy farmer, poultry farmer, rancher, shepherd, beekeeper, forester, forest ranger, arborist, florist, fish farmer, plantation worker, organic farmer, livestock worker, animal caretaker, zookeeper, zoo keeper, animal trainer, dog trainer, dog groomer, pet sitter",
      d: "" },
    food: { wa: "People are eating out and food demand is rising", wd: "Kiosks and machines are replacing this task", skill: S_FLEX,
      a: "chef, cook, head chef, sous chef, pastry chef, kitchen helper, kitchen assistant, dishwasher, restaurant manager, cafe owner, food delivery worker, caterer, sommelier, tea seller, chaiwala, milkman, milk vendor, fast food worker, pizza maker, confectioner, sweet maker",
      d: "" },
    hospitality: { wa: "Travel, events and services are growing", wd: "Online booking and self-service are replacing this task", skill: S_CARE,
      a: "hotel manager, hotel staff, event manager, event planner, wedding planner, tour guide, travel guide, concierge, resort manager, lifeguard, amusement park worker, bellboy",
      d: "travel agent, booking clerk, reservation agent, front desk clerk, hotel receptionist, receptionist, switchboard operator, telephone operator, information clerk, enquiry clerk" },
    personal: { wa: "People still want a human for this", wd: "This service is being replaced by self-service", skill: S_CARE,
      a: "hairdresser, barber, hairstylist, beautician, makeup artist, nail technician, tattoo artist, massage therapist, spa therapist, fitness trainer, personal trainer, gym instructor, yoga instructor, coach, sports coach, life coach, astrologer, priest, pastor, imam, monk, religious worker, funeral director, matchmaker, laundry worker, dry cleaner, dhobi",
      d: "" },
    clean: { wa: "Buildings and cities still need looking after", wd: "Machines are replacing this task", skill: S_FLEX,
      a: "cleaner, janitor, sweeper, housekeeping staff, sanitation worker, garbage collector, waste collector, recycling worker, window cleaner, pest control worker, caretaker, building manager, car washer",
      d: "" },
    safety: { wa: "Public safety and security needs are steady or rising", wd: "Automated systems are replacing this task", skill: S_AI,
      a: "police officer, police, constable, detective, firefighter, fireman, soldier, army officer, navy officer, air force officer, security guard, watchman, bodyguard, prison officer, customs officer, immigration officer, civil servant, government officer, ias officer, ips officer, diplomat, politician, minister, policy analyst, inspector, tax officer, disaster manager, coast guard, government employee, government servant",
      d: "government clerk, court clerk" },
    office: { wa: "Coordination and judgement are still needed", wd: "Software and AI now do much of this paperwork", skill: S_AI,
      a: "office manager, operations executive, operations manager, project coordinator, compliance officer",
      d: "clerk, office clerk, general clerk, filing clerk, document controller, transcriptionist, proofreader, scheduler, mail room clerk, office boy, peon, copy typist, word processor operator, correspondence clerk, personnel clerk, hr clerk, back office executive, librarian, library assistant, library clerk, notary" },
    manage: { wa: "Leading people and change is hard to automate", wd: "Flatter teams and software are reducing this work", skill: "Leadership and social influence",
      a: "manager, general manager, ceo, chief executive officer, managing director, director, founder, entrepreneur, businessman, business man, businesswoman, business owner, shop owner, team leader, supervisor, project manager, product manager, program manager, business development manager, strategy consultant, management consultant, consultant, human resources manager, hr manager, human resources specialist, hr executive, recruiter, talent acquisition specialist, learning and development manager, finance manager, risk manager, change manager, sales manager, marketing manager, scrum master, chief technology officer, chief financial officer, investor, venture capitalist",
      d: "" },
    finance: { wa: "Advice and judgement about money are still wanted", wd: "Routine number work is being automated", skill: S_AN,
      a: "chartered accountant, financial analyst, financial advisor, financial adviser, wealth manager, investment banker, risk analyst, fintech engineer, portfolio manager, fund manager, stock broker, trader, treasury analyst, forensic accountant, company secretary",
      d: "accountant, auditor, tax preparer, tax consultant, banker, bank officer, bank po, loan officer, credit officer, insurance agent, insurance underwriter, underwriter, claims adjuster, claims processor, debt collector, finance clerk, cost accountant" },
    legal: { wa: "Judgement, argument and trust still need people", wd: "AI can now draft and search legal documents", skill: S_AN,
      a: "lawyer, advocate, attorney, barrister, solicitor, judge, magistrate, legal advisor, corporate lawyer, legal counsel, mediator",
      d: "paralegal, legal assistant, legal clerk, typist in court" },
    creative: { wa: "Audiences still want original people and formats", wd: "Generative AI can now produce much of this work", skill: "Creative thinking",
      a: "ux designer, ui designer, ui ux designer, product designer, industrial designer, fashion designer, game designer, animator, vfx artist, art director, creative director, film director, film maker, producer, video editor, videographer, cinematographer, sound engineer, actor, actress, model, musician, singer, composer, dancer, choreographer, comedian, magician, dj, content creator, youtuber, influencer, streamer, podcaster, author, writer, poet, novelist, artist, sculptor, stunt performer, athlete, cricketer, footballer, sports player, professional gamer, chess player, curator, stylist",
      d: "graphic designer, illustrator, copywriter, content writer, technical writer, translator, interpreter, subtitler, photographer, journalist, reporter, editor, news anchor, voice over artist, web designer, desktop publisher, photo editor, sign painter" },
    marketing: { wa: "Reaching customers online is growing work", wd: "Automation now handles much of this outreach", skill: S_AI,
      a: "digital marketer, digital marketing, marketing, marketing specialist, marketing executive, social media manager, seo specialist, brand manager, growth marketer, public relations officer, communications manager, advertising executive, market research analyst, community manager, e commerce manager, ecommerce specialist",
      d: "leaflet distributor, market research interviewer" },
    sales: { wa: "Selling that needs trust still needs people", wd: "Online shopping and automation are replacing this task", skill: "Leadership and social influence",
      a: "sales executive, sales representative, salesman, salesperson, shop assistant, sales assistant, retail salesperson, store manager, retail manager, account manager, business development executive, real estate agent, broker, property dealer, medical representative, merchandiser, wholesaler, shopkeeper, kirana store owner, dropshipper, auctioneer, sales engineer",
      d: "shelf filler, vending machine collector, order clerk, rental clerk, lottery seller, newspaper vendor" }
  };

  /* If nothing matches and Gemini is not connected: one tap, then a fair estimate. */
  const BROAD = [
    ["Care for or teach people", "a", "Care and teaching work is growing", S_CARE],
    ["Build, fix or grow things", "a", "Hands-on work is adding the most jobs", S_FLEX],
    ["Work with technology or data", "a", "Digital work is still expanding", S_AI],
    ["Lead people or decide things", "a", "Judgement and leadership are hard to automate", "Leadership and social influence"],
    ["Make creative work", "a", "Creative thinking is rising in value", "Creative thinking"],
    ["Serve food or customers in person", "a", "Demand for in-person service is rising", S_FLEX],
    ["Process forms, records or payments", "d", "Software and AI now do much of this paperwork", S_AI],
    ["Repeat the same task on a line", "d", "Automation is taking over repeat tasks", S_AI]
  ];

  /* ---------- matching ---------- */
  const ALIAS = { swe: "software engineer", sde: "software developer", dev: "developer", ca: "chartered accountant", hr: "human resources specialist", dr: "doctor", doc: "doctor", prof: "professor", cop: "police officer", pm: "project manager", qa: "qa tester", ux: "ux designer", ui: "ui designer", gp: "general practitioner", rn: "registered nurse", va: "admin assistant" };
  const FILLER = new Set("a an the i am im work as my job is in of at for to senior junior sr jr trainee intern head lead freelance part time".split(" "));
  const single = w => w.length < 4 || /(ss|us|is)$/.test(w) ? w : w.endsWith("ies") ? w.slice(0, -3) + "y" : /(sses|shes|ches|xes)$/.test(w) ? w.slice(0, -2) : w.endsWith("s") ? w.slice(0, -1) : w;
  const words = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean).map(single);
  const clean = s => { const w = words(s).filter(x => !FILLER.has(x)); return w.length ? w : words(s); };
  const key = s => clean(s).join(" ");
  const title = s => s.replace(/\biot\b/g, "IoT").replace(/\b(ai|ac|it|hr|ux|ui|rpa|qa|ias|ips|ceo|cnc|cad|gis|seo|vfx|hvac|dj|vr|ar|ngo|bpo|po)\b/g, m => m.toUpperCase()).replace(/^./, c => c.toUpperCase());

  const entries = [], exact = new Map();
  function add(e) { if (!exact.has(e.key)) { exact.set(e.key, e); entries.push(e); } }
  REPORT.forEach(r => {
    const job = { name: r[0], pct: r[1], mil: r[2], dir: r[3], why: r[4], skill: r[5], basis: "report" };
    [r[0]].concat(r[6].split(",")).forEach(n => add({ key: key(n), label: title(n.trim()), job }));
  });
  Object.keys(F).forEach(f => ["a", "d"].forEach(dir => F[f][dir].split(",").map(s => s.trim()).filter(Boolean).forEach(n => {
    add({ key: key(n), label: title(n), job: { name: title(n), pct: null, mil: null, dir, why: dir === "a" ? F[f].wa : F[f].wd, skill: F[f].skill, basis: "estimate" } });
  })));

  function near(a, b) { /* one or two typos */
    if (a === b) return true;
    if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 2) return false;
    const max = a.length > 7 ? 2 : 1, d = [];
    for (let i = 0; i <= a.length; i++) d[i] = [i];
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length] <= max;
  }

  function expand(q) { const w = clean(q); return w.map(x => ALIAS[x] ? key(ALIAS[x]) : x).join(" ").split(" ").filter(Boolean); }

  /* score 0..1: how much of what was typed, and of the entry, agree. The last word (the role) counts double. */
  function score(q, e, typing) {
    const k = e.key.split(" ");
    let got = 0, total = 0, head = 0, used = new Set();
    q.forEach((w, i) => {
      const weight = i === q.length - 1 ? 2 : 1; total += weight;
      let best = 0, at = -1;
      k.forEach((x, j) => {
        const s = x === w ? 1 : typing && i === q.length - 1 && x.startsWith(w) && w.length > 1 ? .9 : near(w, x) ? .85 : 0;
        if (s > best) { best = s; at = j; }
      });
      got += best * weight; if (at >= 0) used.add(at);
      if (i === q.length - 1) head = best && at === k.length - 1 ? 1 : best ? .5 : 0;
    });
    if (!got) return 0;
    return (got / total) * .7 + (used.size / k.length) * .2 + head * .1;
  }

  function search(text, limit, typing) {
    const q = expand(text); if (!q.length) return [];
    return entries.map(e => ({ e, s: score(q, e, typing) })).filter(x => x.s > .45)
      .sort((a, b) => b.s - a.s || a.e.key.length - b.e.key.length).slice(0, limit || 6);
  }

  /* words too broad to answer with one verdict */
  const PICK = {
    developer: "software developer, web developer, full stack developer, app developer",
    software: "software developer, software engineer, software tester",
    engineer: "software engineer, mechanical engineer, civil engineer, electrical engineer",
    analyst: "data analyst, business analyst, financial analyst",
    assistant: "admin assistant, executive assistant, shop assistant, teaching assistant",
    officer: "police officer, government officer, bank officer, army officer",
    technician: "lab technician, electrician, mobile repair technician, ac technician",
    sales: "sales executive, shop assistant, telemarketer",
    designer: "ux designer, graphic designer, fashion designer, interior designer",
    operator: "machine operator, computer operator, crane operator, telephone operator",
    clerk: "data entry clerk, office clerk, stock clerk, bank clerk",
    writer: "content writer, author, technical writer"
  };
  const NOTES = {
    student: "You have not boarded yet. Type the job you want to do.",
    homemaker: "The report counts paid jobs only. Type a paid job you are curious about.",
    housewife: "The report counts paid jobs only. Type a paid job you are curious about.",
    retired: "Type the job you used to do, or one that someone you know does.",
    unemployed: "Type a job you have done, or one you would like to do."
  };

  Object.keys(PICK).forEach(k => { const v = PICK[k]; delete PICK[k]; PICK[key(k)] = v; });

  /* -> { job } when sure, { choose:[...] } when two answers disagree, or {} when unknown */
  function find(text) {
    const q = expand(text), joined = q.join(" ");
    if (NOTES[joined]) return { note: NOTES[joined] };
    if (!PICK[joined] && exact.has(key(text))) return { job: exact.get(key(text)).job };
    if (PICK[joined]) return { choose: PICK[joined].split(", ").map(n => exact.get(key(n))).filter(Boolean) };
    if (exact.has(joined)) return { job: exact.get(joined).job };
    const hits = search(text, 6, false);
    if (!hits.length || hits[0].s < .68) return {};
    const rivals = hits.filter(h => h.s >= hits[0].s - .02);
    if (rivals.some(h => h.e.job.dir !== hits[0].e.job.dir)) return { choose: rivals.slice(0, 4).map(h => h.e) };
    return { job: hits[0].e.job };
  }

  const seen = new Set();
  return {
    find, search, BROAD,
    count: entries.length,
    list: () => [...new Map(entries.map(e => [e.label, { label: e.label, dir: e.job.dir }])).values()],
    report: REPORT.map(r => exact.get(key(r[0])).job).filter(j => !seen.has(j.name) && seen.add(j.name)),
    byName: n => (exact.get(key(n)) || {}).job
  };
})();
