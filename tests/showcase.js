// Run against a disposable copy of index.html with this script inserted at the end.
// See README.md for the PowerShell command. This file stays outside the served site.
window.addEventListener('load', async () => {
  const get = selector => document.querySelector(selector);
  const click = selector => get(selector).click();
  const message = () => get('#demo .feedback').textContent;
  let count = 0;
  function check(condition, description) {
    if (!condition) throw Error(description);
    count++;
  }
  function select(element, index) {
    element.selectedIndex = index;
    element.dispatchEvent(new Event('change'));
  }
  function close() {
    click('dialog form button');
    check(!get('dialog').open, 'close should dismiss the demo');
  }
  try {
    await document.fonts.ready;
    for (const key of ['checkin', 'mines', 'budget', 'match']) {
      click('[data-story="' + key + '"]');
      check(get('dialog').open && get('#storyBody').childElementCount === 3, key + ' story');
      click('#switchMode');
      check(!get('#demo').hidden && get('#storyBody').hidden, key + ' demo');
      check(get('dialog').scrollWidth <= get('dialog').clientWidth, key + ' overflow');
      close();
    }
    click('[data-demo="checkin"]');
    const ticket = get('#demo select');
    click('.run');
    check(message().includes('Admission verified'), 'valid QR');
    click('#switchMode');
    click('#switchMode');
    click('.run');
    check(message().includes('Already checked'), 'duplicate after reading story');
    select(ticket, 1);
    click('.run');
    check(message().includes('Payment pending'), 'unpaid ticket');
    select(ticket, 2);
    click('.run');
    check(message().includes('No registration'), 'unknown ticket');
    select(ticket, 0);
    click('.run');
    check(message().includes('Already checked'), 'duplicate after switching');
    click('#resetDemo');
    click('.run');
    check(message().includes('Admission verified'), 'reset ticket');
    close();

    click('[data-demo="mines"]');
    const node = index => document.querySelectorAll('.game button')[index];
    const step = index => node(index).click();
    const key = key => get('dialog').dispatchEvent(new KeyboardEvent('keydown', {key}));
    const debt = () => get('.board-stats output').textContent;
    const advance = () => click('.next-move');
    const charge = i => node(i).querySelector('.charge').dataset.color;
    check(charge(24) === '' && charge(38) === 'BLUE' && charge(40) === 'GREEN', 'Orange sees only teammates’ mines');
    advance();
    check(charge(24) === 'RED' && charge(38) === '', 'Blue can warn Orange');
    advance();
    check(debt() === '−5 pts' && charge(24) === 'RED', 'trigger reveals mine and applies penalty');
    check(!node(23).dataset.color && !node(17).dataset.color && node(22).dataset.color === 'RED', '3 × 3 clears paint only within range');
    key('3');
    step(24);
    check(message().includes('teammate') && debt() === '−5 pts', 'occupied cell blocks recovery');
    advance();
    advance();
    check(debt() === '0 pts' && node(24).dataset.color === 'BLUE', 'teammate refund and repaint');
    check(!node(17).dataset.color, 'refund does not restore trail');
    advance();
    advance();
    check(debt() === '−10 pts' && message().includes('Chain reaction'), 'chain applies two penalties');
    check(!node(35).dataset.color && !node(5).dataset.color && node(6).dataset.color === 'GREEN', 'row and column footprints');
    advance();
    check(debt() === '0 pts' && charge(24) === '', 'restart example');
    step(17);
    check(message().includes('directly'), 'diagonal rejected');
    key('ArrowRight');
    check(debt() === '−5 pts', 'arrow key trigger');
    key('a');
    key('d');
    check(debt() === '−5 pts', 'no duplicate penalty on same triggered mine');
    key('a');
    key('3');
    key('s');
    check(debt() === '0 pts', 'WASD teammate recovery');
    key('w');
    key('s');
    check(debt() === '0 pts' && message().includes('Safe crossing'), 'wrong color safely crosses armed mine');
    key('w');
    key('1');
    key('d');
    check(debt() === '−5 pts', 'rearmed mine can be triggered again');
    click('#resetDemo');
    check(debt() === '0 pts' && node(23).dataset.color === 'RED', 'reset restores paint and penalty');
    const fixture = startingBoard();
    fixture.players.RED = 21;
    check(Boolean(movePlayer(fixture, 'RED', 20).blocked), 'no wrapping between rows');
    fixture.mines = [
      {at:22, color:'RED', shape:'horizontal', triggered:false},
      {at:25, color:'GREEN', shape:'vertical', triggered:false},
      {at:4, color:'BLUE', shape:'square', triggered:false}
    ];
    check(movePlayer(fixture, 'RED', 22).blasts.length === 2 && !fixture.mines[2].triggered, 'chain stops after one extra blast');
    close();

    click('[data-demo="budget"]');
    const [department, phase] = document.querySelectorAll('#demo select');
    const total = () => get('.totals strong').textContent;
    check(total() === '$1,000,000', 'all budgets');
    select(department, 1);
    check(total() === '$500,000', 'Arts budget');
    select(phase, 2);
    check(total() === '$420,000' && get('.track div').style.width === '75%', 'one project');
    select(department, 3);
    check(total() === '$0' && get('.track').hidden && get('.rows').textContent.includes('No projects'), 'empty selection');
    close();

    click('[data-demo="match"]');
    const [resume, job] = document.querySelectorAll('#demo textarea');
    const summary = () => get('.coverage strong').textContent;
    check(summary().includes('2 of 4'), 'initial skill coverage');
    resume.value = 'JAVASCRIPT, C++';
    job.value = 'Java JavaScript C++ C++';
    job.dispatchEvent(new Event('input'));
    check(summary().includes('2 of 3'), 'keyword boundaries and duplicates');
    resume.value += ' Java';
    resume.dispatchEvent(new Event('input'));
    check(summary().includes('3 of 3'), 'live update');
    job.value = '';
    job.dispatchEvent(new Event('input'));
    check(summary().includes('Add a recognized'), 'empty job');
    close();
    document.body.dataset.results = 'PASS ' + count + ' checks';
  } catch (error) {
    document.body.dataset.results = 'FAIL ' + error.message + ' at check ' + (count+1);
  }
});
