(() => {
  'use strict';
  const root=document.getElementById('community');
  if(!root)return;
  const $=id=>document.getElementById(id);
  const states={
    open:{image:'assets/giveaway-r222-open.webp?v=evergreen4',alt:'Example $25 giveaway in bizzy server with one winner slot, host Bizzy and voice requirement.',info:'Open · 1 winner · Voice required',controls:'Enter · Entries · Leave'},
    ended:{image:'assets/giveaway-r222-ended.webp?v=evergreen4',alt:'Example completed $25 Bizzy giveaway card showing winner Foreign and host Bizzy.',info:'Ended · Example winner: Foreign',controls:'Winners · Details'}
  };
  const stateButtons=[...root.querySelectorAll('[data-r22-state]')];
  for(const button of stateButtons)button.addEventListener('click',()=>{
    const state=states[button.dataset.r22State];
    if(!state)return;
    for(const b of stateButtons)b.setAttribute('aria-pressed',String(b===button));
    $('r22-giveaway-image').src=state.image;
    $('r22-giveaway-image').alt=state.alt;
    $('r22-giveaway-info').textContent=state.info;
    $('r22-giveaway-controls').textContent=state.controls;
  });
  const games={"wordrush": {"name": "Word Rush", "description": "Find a valid dictionary word containing the letter fragment. Everyone has three lives.", "command": "wordrush normal"}, "wordchain": {"name": "Word Chain", "description": "Use a new dictionary word beginning with the shown last letter. Take turns.", "command": "wordchain normal"}, "typerace": {"name": "Type Race", "description": "Type the displayed original sentence exactly. Fastest correct answer scores.", "command": "typerace normal"}, "hangman": {"name": "Hangman", "description": "Guess a letter or the whole word; reveal the last letter or word to score.", "command": "hangman normal"}, "tictactoe": {"name": "Tic-Tac-Toe", "description": "Two players take turns placing marks; three in a row wins.", "command": "tictactoe @member"}, "memory": {"name": "Memory", "description": "Memorize a short pattern, then type the pattern after it is hidden.", "command": "memory normal"}, "numberguess": {"name": "Number Guess", "description": "Find the secret number using higher/lower clues.", "command": "numberguess normal"}, "trivia": {"name": "Trivia Battle", "description": "First correct answer to an original general-knowledge question scores.", "command": "trivia normal"}, "scramble": {"name": "Scramble", "description": "Unscramble the letters to find the dictionary word.", "command": "scramble normal"}, "mathrace": {"name": "Math Race", "description": "First correct arithmetic answer scores.", "command": "mathrace normal"}, "rps": {"name": "Rock Paper Scissors", "description": "Two players select privately. First to two wins.", "command": "rps @member"}, "duel": {"name": "Duel", "description": "Challenge another member to a randomized skill game.", "command": "duel @member"}};
  const gameButtons=[...root.querySelectorAll('[data-r22-game]')];
  for(const button of gameButtons)button.addEventListener('click',()=>{
    const key=button.dataset.r22Game,game=games[key];
    if(!game)return;
    for(const b of gameButtons)b.setAttribute('aria-pressed',String(b===button));
    const prefix=window.BIZZY_CATALOG?.meta?.prefix||',';
    $('r22-game-title').textContent=game.name;
    $('r22-game-description').textContent=game.description;
    $('r22-game-command').textContent=prefix+game.command;
    $('r22-game-copy').dataset.copy=prefix+game.command;
    $('r22-game-link').href='commands.html#command/'+encodeURIComponent(key);
  });
})();
