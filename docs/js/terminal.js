// A small fake shell. Used by the ~ overlay and by cartridge 04 (Hack the terminal).
import { store, ACHIEVEMENTS } from './store.js';
import { TOOLS, WORKS, LINKS, GAMES } from './data.js';

const PASSPHRASE = 'creative';

export const rot13 = (s) =>
  s.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });

const FILES = {
  'readme.txt': () => 'Welcome to the exhibition.\nNothing here is accidental. Except the bugs.\n\nType help for commands.',
  'tools.txt': () => TOOLS.map(([k, v]) => `${k.padEnd(11)}${v.join(', ')}`).join('\n'),
  'works.txt': () => WORKS.map((w) => `${w.n}  ${w.title.padEnd(26)}${w.medium}`).join('\n'),
  'notes.log': () =>
    '[log] moved the secret room behind this terminal.\n[log] passphrase = the adjective in my tagline.\n[log] stored it in a dotfile, rot13. nobody reads dotfiles.',
  '.secret': () =>
    'PERNGVIR\n\n-- encoded with a cipher older than computers.\n-- caesar would have rotated it 13 times.\n-- this terminal happens to have a rot13 command.',
  '.bash_history': () => 'ls -a\ncat .secret\nrot13 ********\nunlock ********\nsudo make me a sandwich',
};

const COMMANDS = ['help', 'ls', 'cat', 'rot13', 'hack', 'unlock', 'whoami', 'about', 'works', 'tools', 'contact', 'play', 'trophies', 'invert', 'clear', 'exit', 'date', 'echo', 'history', 'git', 'reset'];

const HELP = `help            this list
ls [-a]         list files
cat <file>      print a file
rot13 <text>    rotate letters by 13
hack            start the break-in
unlock <word>   try a passphrase
whoami · about · works · tools · contact
play <game>     ${Object.keys(GAMES).join(' | ')}
trophies        your achievements
invert          flip the colours
clear · exit`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class Terminal {
  /**
   * @param {HTMLElement} root
   * @param {{ close?: Function, play: Function, openSecret: Function, invert: Function, reduced: boolean }} api
   * @param {{ intro?: string, autorun?: string, id?: string }} opts
   */
  constructor(root, api, opts = {}) {
    this.root = root;
    this.api = api;
    this.history = [];
    this.hIndex = 0;
    this.attempts = 0;
    const id = opts.id || 'term-input';
    root.innerHTML = `<div class="term">
  <div class="term-log" role="log" aria-live="polite" aria-label="Terminal output"></div>
  <form class="term-line" autocomplete="off">
    <label class="term-prompt" for="${id}">guest@sm-001:~$</label>
    <input class="term-input" id="${id}" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-describedby="${id}-hint">
    <span class="sr-only" id="${id}-hint">Type help and press Enter.</span>
  </form>
</div>`;
    this.log = root.querySelector('.term-log');
    this.input = root.querySelector('.term-input');
    root.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = this.input.value;
      this.input.value = '';
      this.exec(v);
    });
    this.input.addEventListener('keydown', (e) => this.onKey(e));
    this.log.addEventListener('click', () => {
      if (!window.getSelection()?.toString()) this.input.focus();
    });
    this.print(opts.intro || 'SM-001 terminal. Type help, then press Enter.', 'ok');
    if (opts.autorun) this.exec(opts.autorun);
  }

  focus() {
    this.input.focus({ preventScroll: true });
  }

  destroy() {
    this.root.innerHTML = '';
  }

  // Each part is a string or { text, href, cls }. Text is never parsed as HTML.
  print(parts, cls) {
    const row = document.createElement('div');
    if (cls) row.className = cls;
    for (const p of [].concat(parts)) {
      if (typeof p === 'string') row.append(p);
      else if (p.href) {
        const a = document.createElement('a');
        a.href = p.href;
        a.textContent = p.text;
        if (!p.href.startsWith('mailto:')) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        row.append(a);
      } else {
        const s = document.createElement('span');
        s.className = p.cls || '';
        s.textContent = p.text;
        row.append(s);
      }
    }
    this.log.append(row);
    this.log.scrollTop = this.log.scrollHeight;
  }

  async slow(lines, cls) {
    for (const l of lines) {
      this.print(l, cls);
      if (!this.api.reduced) await wait(260);
    }
  }

  onKey(e) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (!this.history.length) return;
      e.preventDefault();
      this.hIndex = Math.max(0, Math.min(this.history.length, this.hIndex + (e.key === 'ArrowUp' ? -1 : 1)));
      this.input.value = this.history[this.hIndex] || '';
    } else if (e.key === 'Tab') {
      const v = this.input.value;
      const parts = v.split(' ');
      const pool = parts.length > 1 ? (parts[0] === 'play' ? Object.keys(GAMES) : Object.keys(FILES)) : COMMANDS;
      const last = parts[parts.length - 1];
      const hits = pool.filter((c) => c.startsWith(last));
      if (last && hits.length === 1) {
        e.preventDefault();
        parts[parts.length - 1] = hits[0];
        this.input.value = parts.join(' ') + (parts.length === 1 ? ' ' : '');
      } else if (last && hits.length > 1) {
        e.preventDefault();
        this.print(hits.join('   '), 'in');
      }
    } else if (e.key === 'Escape' && this.api.close) {
      e.preventDefault();
      this.api.close();
    }
  }

  exec(raw) {
    const line = raw.trim();
    this.print(`$ ${line}`, 'in');
    if (!line) return;
    this.history.push(line);
    this.hIndex = this.history.length;
    const [cmd, ...args] = line.split(/\s+/);
    const fn = this.commands[cmd.toLowerCase()];
    if (fn) fn.call(this, args, line);
    else this.print(`command not found: ${cmd}. Type help.`);
  }

  commands = {
    help() {
      this.print(HELP);
    },
    ls(args) {
      const all = args.includes('-a') || args.includes('-la') || args.includes('-al');
      const names = Object.keys(FILES).filter((n) => all || !n.startsWith('.'));
      this.print((all ? ['.', '..', ...names] : names).join('   '));
    },
    cat(args) {
      const name = args[0];
      if (!name) return this.print('usage: cat <file>');
      const file = FILES[name];
      if (!file) return this.print(`cat: ${name}: no such file. Try ls -a`);
      this.print(file());
    },
    rot13(args) {
      if (!args.length) return this.print('usage: rot13 <text>');
      this.print(rot13(args.join(' ')), 'ok');
    },
    async hack() {
      this.hacking = true;
      await this.slow([
        '> connecting to sm-001 ........... ok',
        '> target: /secret-room',
        '> auth: passphrase required',
        '> usage: unlock <passphrase>',
        '> tip: real hackers read everything. start with  ls -a',
      ]);
    },
    unlock(args) {
      const word = (args[0] || '').toLowerCase();
      if (!word) return this.print('usage: unlock <passphrase>');
      if (word === PASSPHRASE) {
        this.print({ text: 'ACCESS GRANTED', cls: 'ok' });
        this.print('root@sm-001. Opening the secret room…', 'ok');
        store.unlock('root');
        setTimeout(() => this.api.openSecret(), this.api.reduced ? 0 : 900);
        return;
      }
      this.attempts += 1;
      this.print({ text: 'ACCESS DENIED', cls: 'bad' });
      if (word === 'error') return this.print('close. that is the noun. I need the adjective.');
      if (word === 'pernagvir' || word === 'perngvir') return this.print('that is still encrypted. rotate it.');
      const hints = [
        'hint: there is a file you cannot see without  ls -a',
        'hint: rot13 is a command here.',
        'hint: the word sits right before "error." in my tagline.',
      ];
      this.print(hints[Math.min(this.attempts, hints.length) - 1]);
    },
    whoami() {
      this.print('guest. curious, which is a good start.');
    },
    about() {
      this.print('Saptarshi Mahapatra. Full stack developer from India.\nEngineering × design × AI. Builds things, breaks things, automates things,\nand occasionally makes them look beautiful.');
    },
    works() {
      for (const w of WORKS) {
        const parts = [`${w.n}  ${w.title.padEnd(26)}`, { text: 'repo', href: w.repo }];
        if (w.live) parts.push('  ', { text: 'live', href: w.live });
        this.print(parts);
      }
    },
    tools() {
      this.print(FILES['tools.txt']());
    },
    contact() {
      for (const [k, href] of LINKS) this.print([`${k.padEnd(10)}`, { text: href.replace('mailto:', ''), href }]);
    },
    play(args) {
      const id = args[0];
      if (!GAMES[id]) return this.print(`usage: play <game>\n${Object.keys(GAMES).join('\n')}`);
      this.print(`loading ${GAMES[id]}…`, 'ok');
      this.api.play(id);
    },
    trophies() {
      const s = store.state;
      this.print(ACHIEVEMENTS.map((a) => `${s.ach[a.id] ? '●' : '○'} ${a.name.padEnd(14)}${a.hint}`).join('\n'));
    },
    invert() {
      this.api.invert();
      this.print('colours flipped. type invert again to undo.');
    },
    clear() {
      this.log.innerHTML = '';
    },
    exit() {
      if (this.api.close) this.api.close();
      else this.print('there is no exit from a cartridge. press Eject.');
    },
    date() {
      this.print(new Date().toString());
    },
    echo(args) {
      this.print(args.join(' '));
    },
    history() {
      this.print(this.history.map((h, i) => `${String(i + 1).padStart(3)}  ${h}`).join('\n'));
    },
    git(args) {
      if (args[0] !== 'log') return this.print('git: only  git log  works in here.');
      this.print('a1c3e07  feat: add a secret room\n9f2b6d1  fix: make the error creative\n4e8a0c2  chore: hide five ® marks\n0000001  init: curiosity');
    },
    reset(args) {
      if (args[0] !== '--yes') return this.print('this wipes your local scores, marks and achievements.\ntype  reset --yes  to confirm.');
      store.reset();
      this.print('progress wiped. reload the page for a clean start.', 'ok');
    },
    // Unlisted.
    sudo() {
      this.print('nice try. this incident will be reported to /dev/null.');
    },
    rm(args) {
      if (args.join(' ').includes('-rf')) this.print('deleting everything… just kidding. the exhibition is read-only.');
      else this.print('rm: permission denied. it is an exhibition.');
    },
    coffee() {
      this.print('error 418: I am a teapot.');
    },
    xyzzy() {
      this.print('Nothing happens.');
    },
    42() {
      this.print('yes. but what was the question?');
    },
    hello() {
      this.print('hello, internet.');
    },
    hi() {
      this.print('hello, internet.');
    },
    konami() {
      this.print('you have to earn that one. arrows first.');
    },
    matrix() {
      this.print('there is no spoon. only cyan.');
    },
    ssh() {
      this.print('connection refused: you are already inside.');
    },
    cd() {
      this.print('there is only ~.');
    },
    man() {
      this.print('no manual entries. that is the point.');
    },
  };
}
