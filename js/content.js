// Every word and every object in the game lives here, so it is easy to change.

// Where ideas for new things to break get sent
export const IDEAS_TO = 'hello.sanapatel@gmail.com';

export const CREDIT = { name: '@ctrl.alt_sana', url: 'https://www.instagram.com/ctrl.alt_sana/' };

// Reasons to be angry, in buckets.
// Each one is [what it says, what the room says back, the things that turn up in the room].
// The first two things are its own, so they come first and most often. Write one twice to see more of it.
export const BUCKETS = [
  { name: 'Work', reasons: [
    ['This could have been an email', 'So could most people.', ['keyboard', 'laptop', 'monitor', 'mug', 'trophy']],
    ['“Just one small change”', 'The printer is ready for one small change.', ['printouts', 'printer', 'laptop', 'trophy', 'mug']],
    ['final_final_v7', 'There is no v8. Not after today.', ['monitor', 'printouts', 'laptop', 'keyboard', 'clock']],
    ['“Quick call?”', 'It was never quick. It was never just a call.', ['deskphone', 'phone', 'laptop', 'mug', 'clock']],
    ['Meeting about the next meeting', 'This one has a hammer in it.', ['whiteboard', 'clock', 'mug', 'laptop', 'trophy']],
  ] },
  { name: 'Family', reasons: [
    ['“So when are you getting married?”', 'After this. Possibly to the hammer.', ['cards', 'tray', 'plate', 'vase', 'glass', 'phone']],
    ['“Sharma ji’s son did it”', 'Sharma ji’s son isn’t invited.', ['sharma', 'report', 'tray', 'vase', 'plate']],
    ['Nobody refilled the water bottle', 'And nobody ever will. Smash something.', ['bottle', 'glass', 'bottle', 'mug', 'tiffin']],
    ['“You’re always on that phone”', 'Prove them wrong. Break it.', ['phone', 'remote', 'phone', 'plate', 'mug']],
    ['Someone ate my leftovers', 'It had your name on it. Unforgivable.', ['tiffin', 'plate', 'glass', 'mug', 'bottle']],
  ] },
  { name: 'Tech', reasons: [
    ['The wifi. Again.', 'One light. No excuses.', ['router', 'plugs', 'speaker', 'phone', 'laptop']],
    ['The printer knows what it did', 'And it knows you’re coming.', ['printer', 'ink', 'plugs', 'keyboard', 'laptop']],
    ['Updating. Do not turn off.', 'We’ll turn it off.', ['tower', 'laptop', 'keyboard', 'clock', 'plugs']],
    ['Wrong password. It was not.', 'We believe you.', ['keypad', 'laptop', 'phone', 'keyboard', 'tower']],
    ['Buffering at 99%', 'The last 1% is on you.', ['tv', 'router', 'remote', 'speaker', 'laptop']],
  ] },
  { name: 'College', reasons: [
    ['The group project where I was the group', 'Good news. You get to wreck this alone too.', ['planets', 'laptop', 'report', 'calculator', 'mug']],
    ['Attendance: 74%', 'Full marks for attendance here.', ['register', 'portrait', 'clock', 'paper', 'calculator']],
    ['“The paper will be easy”', 'So was your answer. Smash it.', ['portrait', 'answers', 'paper', 'report', 'calculator']],
    ['The portal crashed at 11:58', 'Two minutes. It had two minutes.', ['lab', 'router', 'clock', 'keyboard', 'answers']],
    ['My roommate’s alarm. Not mine.', 'There’s a clock on the shelf. Several, actually.', ['clock', 'kettle', 'clock', 'mug', 'calculator', 'phone']],
  ] },
  { name: 'Life', reasons: [
    ['Someone told me to calm down', 'And has that ever worked?', ['candle', 'vase', 'plant', 'mug', 'teddy']],
    ['My 6 am alarm', 'Your turn to wake it up.', ['cuckoo', 'clock', 'mug', 'phone', 'clock']],
    ['Left on read', 'Leave something in pieces.', ['teddy', 'phone', 'candle', 'vase', 'glass']],
    ['Traffic. Just traffic.', 'Nothing in here moves slowly.', ['rickshaw', 'cone', 'clock', 'cone', 'phone']],
    ['Nothing. Everything.', 'Say no more.', ['plant', 'plate', 'printer', 'vase', 'teddy', 'candle']],
  ] },
];
// When you write your own reason, these words decide what turns up
export const WORDS = [
  [/marri|shaadi|rishta|wedding|\baunt|relative|cousin/i, ['cards', 'tray', 'plate', 'vase', 'glass', 'sharma']],
  [/wi-?fi|internet|network|signal|router|buffer/i, ['router', 'plugs', 'tv', 'speaker', 'phone']],
  [/print|\bink\b/i, ['printer', 'ink', 'printouts', 'plugs', 'laptop']],
  [/password|login|log in|otp|update|updating|laptop|computer|software|\bapp\b/i, ['tower', 'keypad', 'laptop', 'keyboard', 'monitor']],
  [/alarm|sleep|morning|wake|late\b|monday/i, ['clock', 'cuckoo', 'clock', 'mug', 'phone']],
  [/traffic|driver|\bauto\b|rickshaw|cab|parking|commute|\broad|signal|metro|\bbus\b/i, ['rickshaw', 'cone', 'cone', 'clock', 'phone']],
  [/exam|marks|teacher|professor|college|school|class|assignment|study|attendance|hostel/i, ['register', 'answers', 'portrait', 'report', 'calculator', 'paper']],
  [/dish|cook|food|kitchen|dinner|lunch|chai|tea|coffee|maid|clean|leftover|tiffin/i, ['tiffin', 'plate', 'tray', 'glass', 'mug']],
  [/\bex\b|breakup|broke up|crush|dating|ghost|love|boyfriend|girlfriend|valentine/i, ['teddy', 'phone', 'candle', 'vase', 'glass']],
  [/phone|call|text|message|whatsapp|insta|reply|read\b/i, ['phone', 'deskphone', 'teddy', 'remote', 'glass']],
  [/cloth|laundry|wash|dress|shirt/i, ['tshirt', 'tshirt', 'glass', 'mug', 'bottle']],
  [/mum|mom|dad|papa|mummy|parents|family|brother|sister|sharma/i, ['remote', 'sharma', 'tiffin', 'plate', 'vase', 'bottle']],
  [/work|boss|office|client|meeting|deadline|email|job|manager|salary|appraisal/i, ['whiteboard', 'trophy', 'printer', 'keyboard', 'deskphone', 'printouts']],
  [/calm|relax|breathe|stress|yoga|therapy|adult/i, ['candle', 'plant', 'teddy', 'vase', 'mug']],
];
export const MIX = ['plate', 'vase', 'glass', 'mug', 'clock', 'phone', 'plant', 'candle', 'teddy', 'kettle', 'speaker', 'cone'];
// Always ready, because the game draws these itself
export const BASICS = ['plate', 'mug', 'glass', 'vase'];

// What the room says when something breaks. Three lists for each thing: a light hit, a proper hit, a brutal hit.
// Every line has to make sense for that one thing.
export const REMARKS = {
  plate:    [['One less to wash.', 'Clean break.'], ['Dinner is cancelled.', 'Straight off the menu.'], ['That plate is dust.', 'Plate? What plate?']],
  mug:      [['Tea break over.', 'Someone’s favourite, that.'], ['No more chai in that.', 'Coffee can wait.'], ['That mug is history.', 'Superglue won’t help.']],
  glass:    [['Mind your feet.', 'Half full, fully broken.'], ['Cheers.', 'Last round.'], ['That’s sand again.', 'Glass everywhere.']],
  vase:     [['Nobody liked that vase.', 'It was a gift. Was.'], ['Probably an heirloom.', 'No flowers this year.'], ['That vase is a mosaic now.', 'Good luck gluing that.']],
  clock:    [['Snoozed.', 'Time’s up.'], ['No more alarms.', 'Time flies. So did that.'], ['Time of death: now.', 'You killed time.']],
  phone:    [['Missed call.', 'Do not disturb.'], ['No new messages. Ever.', '47 unread. All gone.'], ['Block, delete, smash.', 'Seen. And ended.']],
  router:   [['Connection lost.', 'It needed a restart.'], ['Wifi: disconnected.', 'No signal. No problem.'], ['Offline for good.', 'Buffering forever.']],
  laptop:   [['Unsaved changes.', 'Shut down.'], ['Force quit.', 'Meeting over.'], ['That’s one way to log off.', 'Ctrl, Alt, Destroy.']],
  printer:  [['Paper jam solved.', 'It never liked you either.'], ['Low ink. No printer.', 'Out of order.'], ['It had that coming.', 'It will never beep again.']],
  portrait: [['Class dismissed.', 'Detention is over.'], ['No more homework.', 'She saw that coming.'], ['School’s out.', 'Expelled. Her, not you.']],
  report:   [['Marks: gone.', 'Nobody has to sign that.'], ['Fail? What fail?', 'Parents’ meeting cancelled.'], ['Grades are confetti now.', 'Zero marks left.']],
  tshirt:   [['Never liked that one.', 'It was due for a wash.'], ['No ironing needed.', 'Now it’s two shirts.'], ['Straight to the rag pile.', 'Not even a duster now.']],
  cards:     [['RSVP: no.', 'Save the date. For something else.'], ['The guest list is now zero.', 'Invitations: sent flying.'], ['The wedding is off.', 'Nobody is getting married today.']],
  tray:      [['No chai for the guests.', 'Samosas on the floor.'], ['The boy’s family can leave now.', 'You’re not carrying that tray out.'], ['Chai over. Meeting over.', 'That’s the end of the small talk.']],
  sharma:    [['Smile, Sharma ji’s son.', 'First class. First to break.'], ['Let’s see him top this.', 'Not so perfect now.'], ['Sharma ji will hear about this.', 'He still lives at home, by the way.']],
  bottle:    [['Still empty.', 'Somebody should have filled that.'], ['Crushed.', 'Now it’s nobody’s turn.'], ['Nobody has to refill it now.', 'It was empty anyway.']],
  remote:    [['The plastic cover did nothing.', 'Volume: down.'], ['Nobody’s changing the channel now.', 'Finally unwrapped.'], ['They kept that safe for nine years.', 'That’s the end of the serial.']],
  tiffin:    [['Lunch break.', 'That lid was never coming off.'], ['Three layers. All empty.', 'The leftovers are avenged.'], ['Nobody’s eating from that again.', 'Justice for the last gulab jamun.']],
  keyboard:  [['Escape.', 'Caps lock: off.'], ['Nobody can reply all now.', 'Kind regards.'], ['Every key has left the chat.', 'Sent from my hammer.']],
  printouts: [['Noted.', 'Comments resolved.'], ['Back to version one.', 'All feedback has been addressed.'], ['Approved.', 'No further changes.']],
  monitor:   [['That’s the reminders done.', 'Screen saver: off.'], ['Final. Actually final.', 'File not found.'], ['There is no v8.', 'final_final_broken.']],
  deskphone: [['Call dropped.', 'Please stay on the line.'], ['It was going to ring again.', 'That call is over.'], ['The number you have dialled is in pieces.', 'Now that was quick.']],
  whiteboard:[['Let’s park that.', 'Wiped clean.'], ['Meeting adjourned.', 'Nobody understood it anyway.'], ['No more next steps.', 'The plan had too many arrows.']],
  trophy:    [['Employee of the moment.', 'Demoted.'], ['They could have given a raise.', 'It was plastic anyway.'], ['You’ve earned that.', 'Best work you’ve done this month.']],
  plugs:     [['Loose connection.', 'That was one plug too many.'], ['Power cut.', 'It was a fire risk anyway.'], ['The whole building felt that.', 'Nothing is charging now.']],
  ink:       [['Low on cyan.', 'Please replace the cartridge.'], ['It said empty. It lied.', 'Full colour at last.'], ['That cost more than the printer.', 'Now the floor is printing.']],
  tower:     [['Update paused.', 'Restarting.'], ['It’s off now.', 'Update failed.'], ['Remind me: never.', 'All updates cancelled.']],
  keypad:    [['Access granted.', 'Try again in never.'], ['Password reset.', 'It was the right code all along.'], ['Nothing left to unlock.', 'No password needed now.']],
  tv:        [['Still loading.', 'Skip intro.'], ['Finally, 100%.', 'No more buffering.'], ['The end. Roll credits.', 'Are you still watching?']],
  speaker:   [['Sorry, I didn’t catch that.', 'Volume: zero.'], ['It has stopped listening.', 'Now it’s a very quiet speaker.'], ['It heard everything. Not any more.', 'Playing: nothing.']],
  planets:   [['Pluto was already out.', 'One planet short.'], ['That took you all night.', 'And your name was last on the slide.'], ['Big bang.', 'Everyone gets the same marks. None.']],
  register:  [['Present.', 'Proxy marked.'], ['Absent. For good.', 'Nobody’s counting now.'], ['Attendance: 100%. Register: 0%.', 'No more roll call.']],
  answers:   [['Out of syllabus.', 'Pens down.'], ['Nobody can check those now.', 'Everybody passes.'], ['Results: postponed for ever.', 'Good luck re-checking those.']],
  lab:       [['An error has occurred.', 'OK.'], ['The portal is closed.', 'Not responding. Ever.'], ['Submitted at 11:57.', 'Deadline extended.']],
  kettle:    [['No noodles tonight.', 'Off the boil.'], ['The warden will never find it.', 'That was banned anyway.'], ['No more midnight noodles.', 'Your roommate will ask about that.']],
  calculator:[['Syntax error.', 'Divided by zero.'], ['That doesn’t add up any more.', 'Show your working.'], ['Answer: you win.', 'Reduced to its simplest form.']],
  candle:    [['Breathe in.', 'Very calming.'], ['So much inner peace.', 'Notes of lavender and rage.'], ['Totally calm now.', 'That’s the relaxing part done.']],
  cuckoo:    [['Cuckoo.', 'The bird saw that.'], ['The bird can sleep in now.', 'Five more minutes. For ever.'], ['6 am has been cancelled.', 'Not another peep.']],
  teddy:     [['Right in the stuffing.', 'He’s fine. He’s a teddy.'], ['Seen. Shredded.', 'That heart was fake anyway.'], ['Message delivered.', 'Nobody needed that hug.']],
  rickshaw:  [['Horn OK please.', 'He wasn’t going that way anyway.'], ['No extra fare.', 'By meter, or by hammer?'], ['The lane is clear.', 'That’s one way to beat traffic.']],
  cone:      [['Diversion ahead.', 'Road work ends.'], ['That lane is open now.', 'Traffic is moving again.'], ['It had one job.', 'No more diversions.']],
  plant:     [['It was already like that.', 'Should have watered it.'], ['Low maintenance now.', 'It had a good week.'], ['Back to the soil.', 'One less thing to look after.']],
  todo:     [['One reason less.', 'That’s one way to deal with it.'], ['Crossed off.', 'Problem: torn up.'], ['That reason is confetti.', 'You just let it go.']],
};

// What the room says when you go again with the same reason
export const AGAIN = ['Round two. Everything is back on the shelf.', 'Still on this? Good.', 'The room was hoping you’d say that.'];

// The levels. from: how many points it takes. name: also your title on the result.
// news: what changes in the room when you get there.
export const LEVELS = [
  { from: 0, name: 'Slightly lighter' },
  { from: 100, name: 'Visibly calmer', news: 'Surprises now drop from the ceiling.' },
  { from: 300, name: 'Properly emptied out', news: 'Now for the real reason.' },
  { from: 550, name: 'A menace to crockery', news: 'Everything comes back twice as fast.' },
  { from: 900, name: 'Banned from kitchen shops', news: 'Two surprises at a time.' },
  { from: 1400, name: 'Completely at peace', news: 'Last level. Every point counts double.' },
];

// Every so often the room asks if you're still angry. This is the line under the question.
// n: how many of the thing you broke most. what: its name, like phones.
export const JOKES = [
  (n, what) => `Mostly ${what}. What did they ever do to you?`,
  (n, what) => `${n} of them were ${what}. They’ve started a support group.`,
  (n, what) => `${n} ${what} so far. The shop is sending us a bill.`,
  (n, what) => `${n} ${what}. At this point it counts as exercise.`,
  (n, what) => `We’ve stopped counting. Fine, we haven’t. ${n} ${what}.`,
];
export const FAIR = 'A bit of everything. Very fair of you.';

// The demo the very first time someone plays. how: what the hand does. id: what it does it to.
export const DEMO = [
  { how: 'tap', id: 'mug', say: 'Tap to hit.' },
  { how: 'throw', id: 'clock', say: 'Grab it. Fling it at the wall.' },
  { how: 'tear', id: 'tshirt', say: 'Tear cloth and paper with both hands.' },
  { how: 'hold', id: 'printer', say: 'Pick a tool. Hold to build up your rage.' },
  { how: 'gun', id: 'vase', say: 'Or just use the gun. It reloads itself.' },
];

// What it says while you hold the button. [from this many decibels, line]
export const LOUD = [
  [0, 'Let it out.'],
  [70, 'Louder.'],
  [95, 'The neighbours are listening.'],
  [120, 'Louder than a wedding DJ.'],
  [140, 'Louder than a plane taking off.'],
  [165, 'Louder than Diwali night.'],
  [194, 'Air can’t get any louder than this.'],
  [250, 'They heard you in space.'],
];

// Who heard you, once you let go. [from this many decibels, who]
export const HEARD = [
  [0, 'That’s some of it out'],
  [120, 'The neighbours heard that'],
  [150, 'The whole colony heard that'],
  [194, 'Three pin codes heard that'],
  [250, 'Space heard that'],
];

// Guests: a blow-up toy that turns up at level 3 instead of the T-shirt, when your reason matches.
// Pictures: art/<id>.webp and art/<id>-2.webp (after a beating). air: how many light taps she can take.
export const GUESTS = [
  {
    id: 'auntie', match: /marri|shaadi|rishta|wedding|\baunt/i, air: 26, weak: 'chappal', news: 'Someone’s here to see you.', hint: 'Hit her. The chappal works best.', noGun: 'Not the gun. Try the chappal.',
    ask: ['So, when are you getting married?', 'I’m only asking, beta.', 'I know a very good family.', 'They have a house in Canada.', 'Your cousin has two kids now.', 'What will people say?', 'Shall I share your biodata?', 'Just meet once. What’s the harm?', 'You’re not getting any younger.'],
    hurt: ['My glasses!', 'So that’s a maybe?', 'I’m telling your mother.', 'Is there someone already?', 'This is why you’re single.', 'Fine. What about next year?', 'I held you when you were a baby!'],
    bye: 'At least invite me to the weddiiing…', say: ['She’ll be back at the next wedding.', 'That’s a no, auntie.', 'Question answered.'], bonus: 40,
  },
];

// The giant T-shirt that drops in front of you at the start of level 3
export const SHIRT = { level: 3, bonus: 20, say: ['Now that’s two giant T-shirts.', 'Both hands. Respect.', 'XXL. Extra extra lost.'] };

// What the room says when you write your own
export const OWN_REPLIES = ['That would do it.', 'Valid. Completely valid.', 'Say no more.', 'Then let’s begin.', 'We’ve cleared the room for you.'];

export const LINES = {
  hint: 'Tap to hit. Hold to build up your rage, then let go.',
  combo: 'Break 3 things quickly and every point counts double.',
  hintRip: 'Grab it and pull it apart. Two fingers work too.',
  hintGun: 'Hold to fire.',
  hintBroom: 'Drag along the floor to sweep.',
  messy: 'It’s getting messy. There’s a broom, if you care.',
  mess: 'Okay, let’s look at your masterpiece of a mess.',
  clean: 'Do you want to clean this mess up now?',
  shirt: 'Grab it with both hands and pull it apart.',
  poke: 'Don’t poke it. Pull it apart.',
  cleaning: 'Drag the broom. Push it all off the edge.',
  noMess: 'There’s nothing to sweep yet.',
  swept: 'All clean. Go and ruin it again.',
  best: 'New best score.',
  idea: 'Tell us, and we’ll make sure it’s there next time.',
  ideaSent: 'Press send in your email, and it’s on the list for next time.',
  already: 'You already swept it all up. Who are you?',
  yourTurn: 'Your turn. Break anything.',
  cleanYes: 'Look at you. Rage and responsibility.',
  cleanNo: 'Fair. Let it be someone else’s problem for once.',
  hold: 'Hold until the anger is completely out.',
  notYet: 'There’s still some in there. Hold it again.',
  allOut: 'It’s all out. Let go when you’re ready.',
};

// mass: 1 is about one full mug. hp: how much hitting it takes.
// frag: how badly a fall hurts it. pieces: how many bits it breaks into.
export const OBJECTS = {
  plate:    { name: 'plate', many: 'plates', h: 215, ratio: 453 / 471, mass: 0.5, hp: 0.9, frag: 3, pieces: 11, material: 'ceramic', sound: 'plate', edge: '#f3dcc4', shape: 'plate' },
  mug:      { name: 'mug', many: 'mugs', h: 150, ratio: 465 / 383, mass: 0.9, hp: 1.6, frag: 2, pieces: 10, material: 'ceramic', sound: 'mug', edge: '#e9c3a5', shape: 'mug' },
  glass:    { name: 'glass', many: 'glasses', h: 140, ratio: 338 / 390, mass: 0.35, hp: 0.6, frag: 4, pieces: 22, material: 'glass', sound: 'glass', edge: '#ffe9d2', shape: 'glass' },
  vase:     { name: 'vase', many: 'vases', h: 235, ratio: 256 / 485, mass: 1.1, hp: 0.9, frag: 4, pieces: 28, material: 'glass', sound: 'vase', edge: '#ffe9d2', shape: 'vase' },
  clock:    { name: 'alarm clock', many: 'alarm clocks', h: 205, ratio: 343 / 483, mass: 1.2, hp: 2.6, frag: 0.9, pieces: 9, material: 'metal', sound: 'clock', tap: 'tapBell', edge: '#d9a35c', extra: 'springs', shape: 'photo', deep: 0.055, round: 0.05, hollow: true },
  router:   { name: 'wifi', many: 'wifi routers', h: 175, ratio: 607 / 462, mass: 0.7, hp: 2, frag: 0.8, pieces: 9, material: 'plastic', sound: 'router', edge: '#5b4030', extra: 'sparks', shape: 'photo', deep: 0.05, round: 0.035, hollow: true },
  phone:    { name: 'phone', many: 'phones', h: 235, ratio: 229 / 475, mass: 0.4, hp: 1.6, frag: 1.1, pieces: 16, material: 'screen', sound: 'phone', edge: '#ffe1bd', extra: 'sparks', shape: 'photo', deep: 0.011, round: 0.01 },
  todo:     { name: 'to-do list', many: 'notes', h: 165, ratio: 456 / 416, mass: 0.05, hp: 1, frag: 0, pieces: 9, material: 'paper', sound: 'paper', edge: '#ffe9a0', soft: true, on: ['top'] },
  laptop:   { name: 'laptop', many: 'laptops', h: 215, ratio: 534 / 497, mass: 2.6, hp: 3.6, frag: 1, pieces: 12, material: 'plastic', sound: 'laptop', edge: '#8c6b50', extra: 'keys', shape: 'laptop', deep: 0.018, round: 0.016, hollow: true, on: ['bench'] },
  printer:  { name: 'printer', many: 'printers', h: 215, ratio: 669 / 389, mass: 9, hp: 7, frag: 1.8, pieces: 24, material: 'heavy', sound: 'printer', edge: '#e6bb8c', extra: 'sheets', shape: 'photo', deep: 0.13, round: 0.075, hollow: true, on: ['bench'] },
  report:   { name: 'report card', many: 'report cards', h: 205, ratio: 401 / 495, mass: 0.05, hp: 1, frag: 0, pieces: 9, material: 'paper', sound: 'report', edge: '#ffe9cf', soft: true, on: ['top'] },
  portrait: { name: 'teacher', wall: true, many: 'teacher portraits', h: 262, ratio: 421 / 483, mass: 2.2, hp: 2.6, frag: 1.2, pieces: 15, material: 'frame', sound: 'portrait', edge: '#c98a55', extra: 'pane', shape: 'frame', deep: 0.02, round: 0.014, on: ['top'], bulletproof: true },
  tshirt:   { name: 'T-shirt', many: 'T-shirts', h: 225, ratio: 597 / 500, mass: 0.3, hp: 1.3, frag: 0, pieces: 7, material: 'cloth', sound: 'cloth', edge: '#e59a86', soft: true, on: ['top'] },
  // Things that belong to one reason. Pictures: art/<id>.webp
  keyboard:  { name: 'keyboard', many: 'keyboards', h: 128, ratio: 451 / 224, mass: 0.9, hp: 2, frag: 0.9, pieces: 12, material: 'plastic', sound: 'keyboard', tap: 'tapKeys', edge: '#d8c6a4', extra: 'keys', shape: 'photo', deep: 0.022, round: 0.02, hollow: true },
  printouts: { name: 'stack of printouts', many: 'stacks of printouts', h: 178, ratio: 357 / 332, mass: 1.6, hp: 1.8, frag: 0.6, pieces: 14, material: 'stack', sound: 'flutter', edge: '#efe3dc', extra: 'sheets', shape: 'photo', deep: 0.09, round: 0.02 },
  monitor:   { name: 'monitor', many: 'monitors', h: 215, ratio: 380 / 299, mass: 2.4, hp: 2.8, frag: 1.4, pieces: 16, material: 'screen', sound: 'monitor', edge: '#2a2522', extra: 'sparks notes', shape: 'photo', deep: 0.03, round: 0.02, hollow: true, on: ['bench'] },
  deskphone: { name: 'desk phone', many: 'desk phones', h: 168, ratio: 374 / 330, mass: 1.1, hp: 2.2, frag: 0.9, pieces: 12, material: 'plastic', sound: 'ring', tap: 'tapBell', edge: '#d8c6a4', extra: 'keys', shape: 'photo', deep: 0.05, round: 0.04, hollow: true },
  whiteboard:{ name: 'whiteboard', many: 'whiteboards', h: 235, ratio: 410 / 343, mass: 1.8, hp: 2.2, frag: 1.2, pieces: 15, material: 'plastic', sound: 'whiteboard', edge: '#efece4', shape: 'photo', deep: 0.012, round: 0.008 },
  trophy:    { name: 'trophy', many: 'trophies', h: 232, ratio: 272 / 350, mass: 1.2, hp: 2.4, frag: 0.8, pieces: 11, material: 'metal', sound: 'trophy', tap: 'tapBell', edge: '#e0a93c', extra: 'coins', shape: 'photo', deep: 0.06, round: 0.07 },
  cards:     { name: 'wedding card box', many: 'wedding card boxes', h: 168, ratio: 429 / 354, mass: 1.2, hp: 2, frag: 0.9, pieces: 12, material: 'wood', sound: 'cards', edge: '#8c1622', extra: 'confetti', shape: 'photo', deep: 0.09, round: 0.02, guts: '#5c0f18' },
  tray:      { name: 'chai tray', many: 'chai trays', h: 156, ratio: 454 / 327, mass: 1.4, hp: 1.7, frag: 1.6, pieces: 13, material: 'metal', sound: 'tray', tap: 'tapBell', edge: '#cdbfae', extra: 'chai', shape: 'photo', deep: 0.07, round: 0.05 },
  sharma:    { name: 'photo of Sharma ji’s son', many: 'photos of Sharma ji’s son', h: 245, ratio: 359 / 397, mass: 1.8, hp: 2.4, frag: 1.2, pieces: 15, material: 'frame', sound: 'sharma', edge: '#c98a35', extra: 'pane', shape: 'frame', deep: 0.02, round: 0.014, bulletproof: true },
  bottle:    { name: 'empty bottle', many: 'empty bottles', h: 225, ratio: 142 / 404, mass: 0.1, hp: 1.3, frag: 0.5, pieces: 8, material: 'plastic', sound: 'bottle', tap: 'tapHollow', edge: '#efe6dc', shape: 'photo', deep: 0.07, round: 0.09 },
  remote:    { name: 'TV remote', many: 'TV remotes', h: 228, ratio: 181 / 402, mass: 0.35, hp: 1.6, frag: 0.9, pieces: 10, material: 'plastic', sound: 'remote', tap: 'tapKeys', edge: '#3a3532', extra: 'keys', shape: 'photo', deep: 0.018, round: 0.018 },
  tiffin:    { name: 'steel tiffin', many: 'steel tiffins', h: 220, ratio: 263 / 350, mass: 1.6, hp: 2.8, frag: 0.7, pieces: 9, material: 'metal', sound: 'tiffin', edge: '#d9cbb8', extra: 'chips', shape: 'photo', deep: 0.12, round: 0.16, hollow: true },
  plugs:     { name: 'extension board', many: 'extension boards', h: 170, ratio: 402 / 317, mass: 0.8, hp: 2, frag: 0.9, pieces: 11, material: 'plastic', sound: 'zapped', edge: '#e6dccb', extra: 'sparks', shape: 'photo', deep: 0.035, round: 0.025, hollow: true },
  ink:       { name: 'set of ink cartridges', many: 'sets of ink cartridges', h: 160, ratio: 388 / 294, mass: 0.6, hp: 1.6, frag: 0.9, pieces: 12, material: 'plastic', sound: 'ink', edge: '#38302c', extra: 'ink', shape: 'photo', deep: 0.05, round: 0.025 },
  tower:     { name: 'computer', many: 'computers', h: 262, ratio: 264 / 375, mass: 3.4, hp: 4.6, frag: 1.4, pieces: 20, material: 'heavy', sound: 'tower', edge: '#4a3c34', extra: 'sparks keys', shape: 'photo', deep: 0.12, round: 0.016, hollow: true, on: ['bench'] },
  keypad:    { name: 'keypad lock', many: 'keypad locks', h: 228, ratio: 276 / 370, mass: 1.5, hp: 2.6, frag: 0.8, pieces: 11, material: 'metal', sound: 'beeps', edge: '#8d8176', extra: 'keys sparks', shape: 'photo', deep: 0.035, round: 0.025, hollow: true },
  tv:        { name: 'small TV', many: 'small TVs', h: 200, ratio: 437 / 315, mass: 4, hp: 3.4, frag: 1.4, pieces: 17, material: 'screen', sound: 'tv', edge: '#3a2f29', extra: 'sparks', shape: 'photo', deep: 0.07, round: 0.03, hollow: true },
  speaker:   { name: 'smart speaker', many: 'smart speakers', h: 150, ratio: 346 / 283, mass: 0.9, hp: 2.2, frag: 0.8, pieces: 11, material: 'plastic', sound: 'powerdown', tap: 'tapHollow', edge: '#3f3531', extra: 'sparks', shape: 'photo', deep: 0.12, round: 0.17, hollow: true },
  planets:   { name: 'solar system', many: 'solar systems', h: 188, ratio: 404 / 301, mass: 0.15, hp: 1.1, frag: 0.9, pieces: 16, material: 'foam', sound: 'planets', edge: '#f0e6da', extra: 'foam', shape: 'photo', deep: 0.045, round: 0.022 },
  register:  { name: 'register', many: 'registers', h: 188, ratio: 392 / 311, mass: 0.9, hp: 1.9, frag: 0.6, pieces: 12, material: 'stack', sound: 'register', edge: '#8f2024', extra: 'sheets', shape: 'photo', deep: 0.05, round: 0.016 },
  answers:   { name: 'bundle of answer sheets', many: 'bundles of answer sheets', h: 172, ratio: 484 / 349, mass: 1.6, hp: 1.9, frag: 0.6, pieces: 14, material: 'stack', sound: 'answers', edge: '#eadfe0', extra: 'sheets', shape: 'photo', deep: 0.09, round: 0.02 },
  lab:       { name: 'old computer', many: 'old computers', h: 232, ratio: 373 / 352, mass: 5, hp: 3.8, frag: 1.5, pieces: 19, material: 'screen', sound: 'lab', edge: '#b9a37d', extra: 'sparks', shape: 'photo', deep: 0.13, round: 0.06, hollow: true, on: ['bench'] },
  kettle:    { name: 'kettle', many: 'kettles', h: 205, ratio: 359 / 360, mass: 1.1, hp: 2.6, frag: 0.7, pieces: 10, material: 'metal', sound: 'kettle', tap: 'tapMetal', edge: '#b59a78', extra: 'steam', shape: 'photo', deep: 0.11, round: 0.13, hollow: true },
  calculator:{ name: 'calculator', many: 'calculators', h: 215, ratio: 212 / 359, mass: 0.3, hp: 1.6, frag: 0.9, pieces: 11, material: 'plastic', sound: 'calculator', tap: 'tapKeys', edge: '#3d3937', extra: 'keys', shape: 'photo', deep: 0.018, round: 0.02 },
  candle:    { name: 'scented candle', many: 'scented candles', h: 165, ratio: 282 / 347, mass: 0.9, hp: 1.1, frag: 2.4, pieces: 14, material: 'ceramic', sound: 'candle', tap: 'tapGlass', edge: '#f1dfbf', extra: 'steam', shape: 'photo', deep: 0.09, round: 0.13 },
  cuckoo:    { name: 'cuckoo clock', many: 'cuckoo clocks', h: 255, ratio: 321 / 413, mass: 1.4, hp: 2.4, frag: 1.1, pieces: 14, material: 'wood', sound: 'cuckoo', edge: '#8a4a26', extra: 'springs', shape: 'photo', deep: 0.045, round: 0.03, on: ['top'], wall: true, guts: '#5b3018' },
  teddy:     { name: 'teddy', many: 'teddies', h: 228, ratio: 334 / 373, mass: 0.3, hp: 1.8, frag: 0.4, pieces: 10, material: 'soft', sound: 'teddy', tap: 'squeak', edge: '#b88552', extra: 'fluff', shape: 'photo', deep: 0.1, round: 0.1, guts: '#efe4d3' },
  rickshaw:  { name: 'toy auto', many: 'toy autos', h: 212, ratio: 451 / 332, mass: 1, hp: 2.4, frag: 1, pieces: 15, material: 'plastic', sound: 'honk', tap: 'tapPlastic', edge: '#2c7a45', extra: 'springs', shape: 'photo', deep: 0.09, round: 0.05, hollow: true },
  cone:      { name: 'traffic cone', many: 'traffic cones', h: 245, ratio: 293 / 361, mass: 0.8, hp: 2, frag: 0.5, pieces: 9, material: 'plastic', sound: 'cone', tap: 'tapHollow', edge: '#d9512a', shape: 'photo', deep: 0.1, round: 0.1 },
  plant:     { name: 'dead plant', many: 'dead plants', h: 245, ratio: 367 / 367, mass: 1.6, hp: 1.1, frag: 2.4, pieces: 16, material: 'ceramic', sound: 'plant', edge: '#b8623f', extra: 'leaves soil', shape: 'photo', deep: 0.09, round: 0.08, guts: '#5b3a24' },
  paper:    { name: 'paper ball', h: 84, ratio: 229 / 230, mass: 0.04, hp: Infinity, frag: 0, pieces: 0, material: 'ball', sound: 'crumple', edge: '#fff', shape: 'ball' },
};

// Surprises that drop down on a string. Hit them before they go.
export const POPUPS = {
  bomb:    { name: 'sutli bomb', h: 135, ratio: 1, mass: 0.6, hp: 0.5, frag: 9, pieces: 12, material: 'paper', sound: 'blast', edge: '#8a7a2c', shape: 'bomb', say: ['Boom.', 'That got everything.', 'Diwali came early.'] },
  gullak:  { name: 'gullak', h: 150, ratio: 0.94, mass: 0.9, hp: 0.6, frag: 9, pieces: 14, material: 'ceramic', sound: 'pot', edge: '#d98a5a', shape: 'pot', bonus: 20, say: ['Savings: gone.', 'Payday.', 'Mum was saving that.'] },
  balloon: { name: 'paint balloon', h: 170, ratio: 0.82, mass: 0.05, hp: 0.3, frag: 9, pieces: 5, material: 'ball', sound: 'splat', edge: '#d6006a', shape: 'balloon', bonus: 10, say: ['Splat.', 'Now it’s art.', 'Holi, but angry.'] },
};
// Seconds between surprises, and how long each one hangs around
export const POPUP_GAP = [11, 19], POPUP_STAY = 7;

// Tools. power: how hard it hits.
// len: how long it is in photo pixels. head: how far along it hits. swing: seconds.
export const WEAPONS = {
  hand:    { name: 'Hand', power: 1 },
  bat:     { name: 'Bat', power: 1.7, reach: 0.34, len: 430, head: 0.84, swing: 0.1, deep: 0.022, round: 0.03 },
  hammer:  { name: 'Hammer', power: 2.3, reach: 0, len: 340, head: 0.9, swing: 0.12, deep: 0.03, round: 0.03 },
  chappal: { name: 'Chappal', power: 1.1, reach: 0, len: 250, head: 0.76, swing: 0.075, deep: 0.014, round: 0.02 },
  gun:     { name: 'Machine gun', power: 0.75, gap: 0.085, reach: 0 },
};
// Not a weapon. It has its own button.
export const BROOM = { len: 620, deep: 0.03, round: 0.02 };

// To use recorded sounds, put the files in the sounds folder and list them here.
// Anything not listed uses the sound made in js/sound.js.
// Example: glass: ['sounds/glass-1.mp3', 'sounds/glass-2.mp3']
export const SOUND_FILES = {};
