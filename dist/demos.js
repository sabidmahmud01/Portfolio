// app.js looks up a function by the same key used in the HTML template.
const demos = { checkin, mines, budget, match };

// 1. Check-in. Draw one of three sample QR images at its original resolution.
function drawTicket(canvas, rows) {
  const size = 8;
  const border = 4;
  canvas.width = canvas.height = (rows.length + 2 * border) * size;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.fillStyle = 'white';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = 'black';
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === '1') pen.fillRect((x + border) * size, (y + border) * size, size, size);
    }
  });
}

function checkin(root) {
  const select = root.querySelector('select');
  const canvas = root.querySelector('canvas');
  const message = root.querySelector('.feedback');
  const registrations = {
    'BSA-104': { paid: true },
    'BSA-217': { paid: false }
  };
  // A Set remembers unique IDs, even when you switch between tickets.
  const admitted = new Set();

  function displayTicket() {
    drawTicket(canvas, tickets[select.selectedIndex]);
    root.querySelector('strong').textContent = select.value;
    message.dataset.tone = '';
    message.textContent = 'Scan this ticket to check admission. Try scanning a paid ticket twice.';
  }

  select.onchange = displayTicket;
  displayTicket();
  root.querySelector('.run').onclick = () => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(pixels.data, pixels.width, pixels.height);
    message.dataset.tone = 'warn';
    if (!code) {
      message.textContent = 'Unreadable QR code. Select a different ticket.';
      return;
    }
    // The QR contains an ID. Payment status comes from a separate lookup.
    const id = code.data;
    const registration = registrations[id];
    if (!registration) {
      message.textContent = id + ' · No registration found.';
    } else if (!registration.paid) {
      message.textContent = id + ' · Payment pending. Hold admission.';
    } else if (admitted.has(id)) {
      message.textContent = id + ' · Already checked in. Pass used.';
    } else {
      admitted.add(id);
      message.dataset.tone = 'ok';
      message.textContent = id + ' · Admission verified. Welcome, ' + select.value + '!';
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      canvas.animate([{opacity: .45}, {opacity: 1}], {duration: 340});
    }
  };
}

// 2. The mine feature has a separate file, mines.js, for the board and its rules.

// 3. Dashboard. One row per fictional project keeps the totals unambiguous.
function budget(root) {
  const projects = [
    {name:'Studio lighting', department:'Arts', phase:'Design', total:80000, allocated:16000},
    {name:'Recital hall', department:'Arts', phase:'Construction', total:420000, allocated:315000},
    {name:'Lab ventilation', department:'Science', phase:'Construction', total:250000, allocated:100000},
    {name:'Research garden', department:'Science', phase:'Design', total:50000, allocated:5000},
    {name:'Quiet rooms', department:'Library', phase:'Design', total:200000, allocated:64000}
  ];
  const [department, phase] = root.querySelectorAll('select');
  const money = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0});
  const [used, left] = root.querySelectorAll('.legend span');

  function update() {
    const selected = projects.filter(row =>
      (!department.value || row.department === department.value) &&
      (!phase.value || row.phase === phase.value)
    );
    const total = selected.reduce((sum, row) => sum + row.total, 0);
    const allocated = selected.reduce((sum, row) => sum + row.allocated, 0);
    const percent = total ? 100 * allocated / total : 0;
    root.querySelector('.totals small').textContent = selected.length + (selected.length === 1 ? ' project' : ' projects') + ' · Current budget';
    root.querySelector('.totals strong').textContent = money.format(total);
    root.querySelector('.track').hidden = !total;
    root.querySelector('.track div').style.width = percent + '%';
    used.textContent = money.format(allocated) + ' allocated';
    left.textContent = money.format(total - allocated) + ' remaining';

    const rows = root.querySelector('.rows');
    rows.replaceChildren();
    if (!selected.length) rows.textContent = 'No projects match. Try another phase.';
    for (const project of selected) {
      const line = document.createElement('div');
      const name = document.createElement('span');
      const sub = document.createElement('small');
      name.textContent = project.name;
      sub.textContent = project.department + ' · ' + project.phase;
      name.append(sub);
      line.append(name, money.format(project.total));
      rows.append(line);
    }
  }
  for (const [select, field] of [[department, 'department'], [phase, 'phase']]) {
    const choices = new Set(projects.map(row => row[field]));
    for (const value of choices) select.add(new Option(value, value));
    select.onchange = update;
  }
  update();
}

// 4. Skill matching. Compare only the listed keywords in these two text boxes.
function match(root) {
  const skills = ['Python','SQL','Power BI','Git','Excel','JavaScript','TypeScript','React','Node.js',
    'HTML','CSS','Java','C++','FastAPI','Next.js','DAX','pandas','MongoDB','Tableau','Docker','AWS'];
  const [resume, job] = root.querySelectorAll('textarea');
  root.querySelector('details p').textContent = skills.join(', ');

  // Split at punctuation, keeping + for C++ and treating dots as spaces.
  // Surround words with spaces so "Java" won't match "JavaScript".
  function normalize(text) {
    return ' ' + text.toLowerCase().replace(/[^a-z0-9+]+/g, ' ').trim() + ' ';
  }
  function compare() {
    const offered = normalize(resume.value);
    const wanted = normalize(job.value);
    const required = skills.filter(skill => wanted.includes(normalize(skill)));
    const found = required.filter(skill => offered.includes(normalize(skill)));
    const summary = root.querySelector('.coverage strong');
    summary.textContent = required.length
      ? found.length + ' of ' + required.length + ' requested skills mentioned'
      : 'Add a recognized skill to the job description.';
    const list = root.querySelector('.coverage div');
    list.replaceChildren();
    for (const skill of required) {
      const chip = document.createElement('span');
      const present = found.includes(skill);
      chip.textContent = skill + (present ? ' · found' : ' · missing');
      chip.dataset.tone = present ? 'ok' : 'warn';
      list.append(chip);
    }
  }
  resume.oninput = job.oninput = compare;
  compare();
}
