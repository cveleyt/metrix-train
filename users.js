/* Users and programs. Each user logs in with their own username and password and gets their own
   program and their own data on the phone. Login goes through the cloud account, so no password or hash is stored here.
   Elie is the owner and keeps the original storage keys. Everyone else is a tester: name and program
   come from the database at sign in and are kept on the phone in mx.who. This repo is public,
   so never write a tester's name or program here. How to add one: docs/TESTERS.md. */
(function () {
  window.PROGRAMS = { main: window.PROGRAM };
  window.USERS = [
    { id: 'elie', name: 'Elie', hash: '', program: 'main', owner: true, legacy: true }
  ];
  try {
    const w = JSON.parse(localStorage.getItem('mx.who'));
    if (w && w.id && w.program && !window.USERS.some(u => u.id === w.id)) {
      window.PROGRAMS['user:' + w.id] = w.program;
      window.USERS.push({ id: w.id, name: w.name, hash: '', program: 'user:' + w.id });
    }
  } catch (e) { /* no tester on this phone */ }
})();
