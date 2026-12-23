// Each project button's data-story in index.html points to one of these keys.
const stories = {
  checkin: [
    "We had a limited number of meals and needed a quick way to check who had paid. A volunteer could scan an attendee’s QR code with a phone camera.",
    "The browser sent the code to a Next.js API endpoint. The endpoint checked the registration records and returned an eligibility result that the volunteer could see immediately.",
    "The important split was between reading the code and making a decision. The camera supplied an identifier. The registration record determined eligibility."
  ],
  mines: [
    "In Polar Winds, Orange can walk straight into an orange mine that White and Blue can see. That gives teammates a reason to warn each other while they’re painting paths.",
    "I worked on player-specific visibility and the rules the Colyseus server applies after each move. A matching mine clears paint, costs the team five points and can set off one more mine. A different color can reclaim the site to recover five points. The erased trail still needs rebuilding.",
    "In the original game, React Three Fiber renders each player’s view. This small browser demo uses a fixed board and lets one visitor control all three players. It tracks the mine penalty separately from the full game’s collectible scoring."
  ],
  budget: [
    "For meetings with department leaders, I wanted two questions to be easy to answer. How big is the budget, and how much is still available?",
    "A donut chart made small cost categories hard to read. After feedback, I used stacked bars. The full length of each department’s bar shows the total budget, split into allocated and remaining amounts.",
    "I also checked that joining status information to the project records preserved the project count. The dashboard draft is awaiting stakeholder feedback. The illustration here uses sample values."
  ],
  match: [
    "Job descriptions and résumés often describe the same skill in different words. I built a Python service that compares their meaning alongside a check for missing skills.",
    "FastAPI receives the text. A MiniLM model turns each input into a list of numbers called an embedding. Cosine similarity measures how closely the two embeddings point in the same direction.",
    "The result helps someone decide what to review. A similarity score alone can’t tell whether a person is qualified for a role."
  ]
};

const dialog = document.querySelector('dialog');
const demo = document.querySelector('#demo');
const story = document.querySelector('#storyBody');
const switchMode = document.querySelector('#switchMode');
const resetDemo = document.querySelector('#resetDemo');
let project;

// Make a fresh copy of this project's controls, then attach its behavior.
function mountDemo() {
  const template = document.getElementById(project);
  demo.replaceChildren(template.content.cloneNode(true));
  demos[project](demo);
}

// Switching to the story hides the demo but keeps the visitor's progress.
function showMode(interactive) {
  if (interactive && !demo.firstElementChild) mountDemo();
  dialog.classList.toggle('interactive', interactive);
  dialog.querySelector('.label').textContent = interactive ? 'Interactive demo' : 'Inside the project';
  story.hidden = interactive;
  demo.hidden = resetDemo.hidden = !interactive;
  switchMode.textContent = interactive ? 'How it works' : 'Try the demo';
  dialog.scrollTop = 0;
}

document.querySelectorAll('[data-story], [data-demo]').forEach(button => {
  const title = button.closest('article').querySelector('h3').textContent;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', button.textContent + ' · ' + title);
  button.addEventListener('click', () => {
    // A fast reopen can happen before the browser dispatches the last close event.
    demo.replaceChildren();
    project = button.dataset.demo || button.dataset.story;
    document.querySelector('#storyTitle').textContent = title;
    story.replaceChildren(...stories[project].map(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    }));
    showMode(Boolean(button.dataset.demo));
    dialog.showModal();
  });
});
switchMode.onclick = () => showMode(demo.hidden);
resetDemo.onclick = () => {
  mountDemo();
  dialog.scrollTop = 0;
};
dialog.addEventListener('close', () => {
  if (!dialog.open) demo.replaceChildren();
});
dialog.addEventListener('keydown', event => {
  if (project === 'mines' && !demo.hidden) demo.querySelector('.game')?.handleMove(event);
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right ||
                  event.clientY < box.top || event.clientY > box.bottom;
  if (outside) dialog.close();
});

const menu = document.querySelector('#menu');
function toggleMenu(open) {
  document.querySelector('nav').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleMenu(false);
});

// Always show the campus clock in Central time, wherever the visitor lives.
const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit'
});
function updateClock() { document.querySelector('time').textContent = clock.format(new Date()); }
updateClock();
setInterval(updateClock, 10000);

// Use the first sample ticket on the portfolio cover, too.
drawTicket(document.querySelector('.qr'), tickets[0]);
drawMineCover(document.querySelector('.board'));

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      reveal.unobserve(entry.target);
    });
  }, {rootMargin: '0px 0px -30px'});
  document.querySelectorAll('article, .row, #about').forEach(item => {
    item.classList.add('reveal');
    reveal.observe(item);
  });
}
