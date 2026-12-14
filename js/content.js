/* THE FOUR WALLS: content archive.
 * Every piece of personal data lives here. The rest of the mystery engine
 * reads from this file, so the room can be re-furnished without touching logic.
 */
(() => {
  "use strict";

  const ICONS = {
    key: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="10" cy="21" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 17L26 5M22 9l4 4M19 12l3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    shard: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l9 9-5 17H11L7 12z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 12l9 4 9-4M16 16v13" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/></svg>`,
    rune: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v24M8 10l8 6 8-6M8 22l8-6 8 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    letter: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="8" width="24" height="17" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 9l12 9L28 9" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
    photo: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="6" width="22" height="20" rx="1" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 22l5-6 4 4 3-3 4 5" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="20" cy="12" r="2" fill="currentColor" opacity=".7"/></svg>`,
    cube: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l11 6v14l-11 6-11-6V9z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 9l11 6 11-6M16 15v14" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>`,
    match: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="12" width="20" height="13" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 17h20M12 8l2 5M20 9l-1 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  };

  const CONTENT = {
    profile: {
      name: "Prakyath P Nayak",
      handle: "PrakyathPNayak",
      title: "Systems · Robotics · Graphics · Distributed Computing",
      tagline: "A mind, archived as a room.",
      location: "Bengaluru, India",
      degree: "B.Tech Computer Science, PES University",
      cgpa: "9.00 / 10.00",
      bio: "I build things close to the metal and close to the picture: Rust engines for images and soft bodies, reinforcement learning for a walking robot, WebRTC systems for hands across distances. This site is my archive, disguised as a room with four walls and one missing memory.",
      grewUp: "Hiriadka, Udupi",
      email: "prakyathnayakp@gmail.com",
      links: [
        { id: "github", label: "GitHub", url: "https://github.com/PrakyathPNayak" },
        { id: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/in/prakyath-p-nayak/" },
        {
          id: "youtube",
          label: "YouTube: A Shiny Cube",
          url: "https://www.youtube.com/@ashinycube",
        },
        { id: "email", label: "Email", url: "mailto:prakyathnayakp@gmail.com" },
      ],
      quote: "There is no point of being afraid of something. You either can solve it or can't.",
      quoteSource: "A note left in the typewriter",
    },

    projects: [
      {
        id: "ambara",
        name: "Ambara",
        subtitle: "A node-based image processing engine",
        stack: ["Rust", "Tauri"],
        status: "alive",
        blurb:
          "A composable, non-destructive visual workflow: every operation is a node, every graph is a small machine.",
        description:
          "Ambara is a node-based image processing engine with a high-performance Rust backend and a lightweight Tauri interface. Workflows are graphs: nodes validate their types, execution is structured, and the original pixels are never destroyed.",
        highlights: [
          "Rust image pipeline with a 70% speedup on common filters",
          "Node graph with strict type validation and structured execution",
          "Non-destructive, fully composable workflow architecture",
        ],
        whisper: "The first door in the workshop is warm to the touch.",
      },
      {
        id: "xpbdrs",
        name: "xpbdrs",
        subtitle: "Soft bodies, held together by math",
        stack: ["Rust", "XPBD", "Rayon"],
        status: "alive",
        blurb:
          "Extended Position Based Dynamics for soft-body simulation, with cutting, stiffness and real-time pressure.",
        description:
          "xpbdrs implements Extended Position Based Dynamics from the papers up: time-step independent stiffness, stable soft-body behaviour, and parallel execution through Rayon. Co-developed with Nikhil R.",
        highlights: [
          "XPBD soft-body simulation engine",
          "Time-step independent stiffness via linear algebra",
          "Rayon data parallelism for real-time workloads",
          "Interaction and cutting dynamics",
        ],
        whisper: "If you press it, it remembers its shape.",
      },
      {
        id: "cassie",
        name: "Cassie",
        subtitle: "Teaching a biped to walk",
        stack: ["Python", "MuJoCo", "ROS2", "PPO"],
        status: "alive",
        blurb:
          "Physics-based simulation and reinforcement learning for the Cassie bipedal robot, targeting stable directional locomotion.",
        description:
          "A PPO reinforcement learning framework on top of a MuJoCo model of Cassie. LIPM/LPM-based double-support dynamics, spring-damper joints, a validated URDF/Xacro pipeline for ROS2 Humble, and experiments in supervised action pruning and transformer-based motor control.",
        highlights: [
          "PPO locomotion on the Cassie biped",
          "LIPM/LPM double-support phase dynamics",
          "ROS2 Humble URDF/Xacro pipeline, validated in RViz2, Gazebo and MuJoCo",
          "Explorations in supervised action pruning",
        ],
        whisper: "One step. Then another. The room is listening.",
      },
      {
        id: "vrdistributed",
        name: "VRDistributed",
        subtitle: "Hands, sent across the wire",
        stack: ["C++", "Go", "WebRTC", "Raylib", "RSA-AES"],
        status: "alive",
        blurb:
          "A low-latency remote desktop for VR: C++ graphics, a Go orchestration backend, hand tracking and end-to-end encryption.",
        description:
          "Built during an internship at PES University's Center for Innovation and Entrepreneurship (CIE). VRDistributed bridges a C++/Raylib graphics client with a Go orchestration backend, streams hand-controlled video over WebRTC, and encrypts the channel with RSA-AES. Sub-second latency, standard PCs and smartphones.",
        highlights: [
          "C++ Raylib graphics client + Go orchestration backend",
          "Secure, hand-controlled streaming with WebRTC and MediaPipe",
          "RSA-AES end-to-end encryption",
          "Sub-second latency across distributed networks",
        ],
        whisper: "A hand reaches through the wall and is not quite yours.",
      },
      {
        id: "aiyou",
        name: "AiYou",
        subtitle: "A room for language models",
        stack: ["Next.js", "TypeScript", "LanceDB", "RAG"],
        status: "alive",
        blurb:
          "An open-source RAG platform: semantic document search, corrective retrieval, real-time streaming answers.",
        description:
          "AiYou is a retrieval-augmented generation frontend and platform. It supports semantic search over document collections with LanceDB, corrective RAG and query refinement, and real-time LLM response streaming through a modular backend.",
        highlights: [
          "Semantic document search with LanceDB",
          "Corrective RAG and retrieval refinement",
          "Real-time LLM streaming interface",
          "Chain-of-thought, tool calls and autonomous generation",
        ],
        whisper: "It answers in your voice before you ask.",
      },
      {
        id: "joduga",
        name: "Joduga",
        subtitle: "The unfinished machine",
        stack: ["in progress"],
        status: "building",
        blurb:
          "A work in progress. Its blueprint is pinned to the board with one corner still curling.",
        description:
          "Joduga is still in the workshop: part experiment, part promise. The pinned note is intentionally sparse. Some memories have not happened yet.",
        highlights: ["Status: being written", "No spoilers in the archive"],
        whisper: "You can hear it breathing behind the corkboard.",
      },
    ],

    experience: [
      {
        role: "Intern, VRDistributed",
        org: "Center for Innovation and Entrepreneurship (CIE)",
        place: "Bengaluru",
        period: "June 2025 to July 2025",
        points: [
          "Architected a low-latency remote desktop system bridging C++ (Raylib) graphics with a Go orchestration backend.",
          "Implemented secure, hand-controlled video streaming over WebRTC with RSA-AES encryption.",
        ],
      },
      {
        role: "Teaching Assistant, Python",
        org: "PES University",
        place: "Bengaluru",
        period: "Sept 2025 to Dec 2025",
        points: [
          "Facilitated practical lab sessions and debugging for undergraduate students.",
          "Revised curriculum and lab materials with faculty.",
        ],
      },
      {
        role: "Co-head, Logistics",
        org: "The Amateur Manager and Scientist (TAMS)",
        place: "Bengaluru",
        period: "Feb 2024 to Aug 2024",
        points: [
          "Led a core team of 7 and a budget of ₹10 lakh+ for a nationwide event with 5,000+ participants.",
          "Reached 100+ educational institutions through a targeted outreach campaign.",
        ],
      },
    ],

    education: [
      {
        school: "PES University",
        degree: "B.Tech Computer Science",
        place: "Ring Road Campus, Bengaluru",
        period: "Aug 2023 to June 2027",
        detail: "CGPA 9.00 / 10.00",
        notes: "DSA · OS · Software Engineering · Web Technologies · Networks · Data Science · ML",
      },
      {
        school: "KPS Hiriadka",
        degree: "Higher Secondary, Science (PCM)",
        place: "Hiriadka, Udupi",
        period: "June 2021 to June 2023",
        detail: "96.67% · SSLC 96.68%",
        notes: "Where the first drawings and the first circuits happened.",
      },
    ],

    archive: [
      {
        id: "alison-r",
        title: "R Programming for Data Science",
        issuer: "Alison",
        year: "2024",
        note: "Advanced certificate. A language for making data confess.",
        detail:
          "The final exercise was to make a plot confess. I named the dataframe after my hostel room.",
      },
      {
        id: "hackerrank-ps",
        title: "Problem Solving (Basic)",
        issuer: "HackerRank",
        year: "2024",
        note: "A small brass badge for thinking in edge cases.",
        detail:
          "Two stars. I remember the edge case that finally passed: an empty list is still a list.",
      },
      {
        id: "cie-intern",
        title: "CIE Internship Offer",
        issuer: "PES University, CIE",
        year: "2025",
        note: "The summer VRDistributed came alive.",
        detail:
          "Six weeks, one headset, a VR room that only worked when nobody watched it. Nikhil kept the build alive.",
      },
      {
        id: "gate-2026",
        title: "GATE 2026: Computer Science",
        issuer: "IIT Madras / GOAPS",
        year: "2026",
        note: "Application archived. A door marked with an exam number.",
        detail:
          "The application photograph was taken in a hurry. The exam number is a door I have not opened yet.",
      },
      {
        id: "pes-admission",
        title: "PES University Admission",
        issuer: "PES University",
        year: "2023",
        note: "B.Tech Computer Science, Ring Road Campus.",
        detail:
          "The letter arrived before the monsoon. Ring Road, first floor, a whiteboard with too many arrows.",
      },
      {
        id: "kct-receipt",
        title: "KCET Fees Receipt",
        issuer: "Karnataka Examinations Authority",
        year: "2023",
        note: "A receipt from the gate. The number on the wall was not printed here.",
        detail:
          "The receipt was folded in thirds. I have looked at it twice and the number was never 4121.",
        secret: true,
      },
      {
        id: "grade-cards",
        title: "PES Grade Cards, Semesters 1 to 4",
        issuer: "PES University",
        year: "2024 to 2025",
        note: "Nine point zero, kept across semesters.",
        detail: "Semester 4 was the hard one. The 9.00 is an average, not a promise.",
      },
      {
        id: "pu-marks",
        title: "Pre-University Marksheet",
        issuer: "Karnataka School Examination Board",
        year: "2023",
        note: "96.67%. The last door before the degree.",
        detail: "The physics paper felt like a locked room. The marksheet was the key.",
      },
      {
        id: "sslc-marks",
        title: "SSLC Marksheet",
        issuer: "Karnataka Secondary Education Board",
        year: "2021",
        note: "96.68%. The first room, already lit.",
        detail: "The first board exam. I wrote my name, then the answers, then waited a month.",
      },
      {
        id: "vkss",
        title: "Vishwa Konkani Student Scholarship",
        issuer: "Recommendation archive",
        year: "2025",
        note: "A letter written on your behalf. Some doors are opened by other people.",
        detail:
          "Someone wrote a letter on my behalf. I keep it with the certificates I did not earn alone.",
      },
    ],

    skills: [
      {
        group: "Languages",
        items: ["Go", "Rust", "C++", "C", "Python", "Java", "C#", "TypeScript", "Bash"],
      },
      {
        group: "Systems & Web",
        items: ["WebRTC", "WebSockets", "React", "Next.js", "Tauri", "REST", "Docker", "Linux"],
      },
      {
        group: "Graphics & Simulation",
        items: ["Raylib", "OpenGL", "Godot", "Unity", "Unreal", "Blender", "MuJoCo"],
      },
      {
        group: "AI / NLP",
        items: [
          "PyTorch",
          "Transformers",
          "LangChain",
          "LlamaIndex",
          "LanceDB",
          "FAISS",
          "RAG",
          "OCR",
        ],
      },
      {
        group: "Research & Robotics",
        items: [
          "Reinforcement Learning",
          "Imitation Learning",
          "ROS2",
          "Isaac Sim",
          "MediaPipe",
          "Bayesian Statistics",
        ],
      },
      {
        group: "Tiny worlds",
        items: ["Piano", "Flute", "Guitar", "Digital art", "Game development", "Kannada"],
      },
    ],

    clubs: [
      "Change Makers' Society: Head of Operations; organised green hackathons.",
      "Linguista: Kannada mentor for non-native speakers.",
      "Embrione / Kannada Koota: design club, IT domain.",
    ],

    items: {
      "brass-key": {
        name: "Brass key",
        icon: ICONS.key,
        description:
          "Small, cold, and heavier than it looks. Something in this room has a keyhole.",
        lore: "Found behind the crooked frame. Its teeth are cut like a tiny staircase.",
      },
      "shard-one": {
        name: "Cube shard I",
        icon: ICONS.shard,
        description: "A fragment of something that was once whole. It hums when the clock is near.",
        lore: "Taken from the desk drawer. The edges are warm.",
      },
      "shard-two": {
        name: "Cube shard II",
        icon: ICONS.shard,
        description: "The second fragment. It fits against the first like a held breath.",
        lore: "Taken from the wall safe. The number was 4121.",
      },
      "rune-stone": {
        name: "Rune stone",
        icon: ICONS.rune,
        description:
          "A flat black stone with a pale branching mark. It seems to be facing something.",
        lore: "The mirror gave it up after the clock struck a quarter past three.",
      },
      "old-photo": {
        name: "Old photograph",
        icon: ICONS.photo,
        description:
          "A photograph of a room that looks like this one, taken from slightly behind you.",
        lore: "It was inside the typewriter. You do not remember putting it there.",
      },
      matchbox: {
        name: "Matchbox",
        icon: ICONS.match,
        description: "One match left. The label says 'A SHINY CUBE'.",
        lore: "Found on the shelf. Lighting the lamp makes the room feel less empty.",
      },
      cube: {
        name: "The cube",
        icon: ICONS.cube,
        description: "Two shards, one shape. It is not glowing. It is remembering.",
        lore: "The archive is complete enough to be a memory.",
      },
    },

    clues: {
      clock: {
        title: "A note behind the corkboard",
        text: "The study clock stopped at a quarter past three. The mirror has been waiting ever since.",
      },
      safe: {
        title: "Numbers, pinned",
        text: "A pencilled line under the gate sketch: 'the gate opened at 4121'. Four digits. A wall safe in the study, perhaps.",
      },
      mirror: {
        title: "The reversed message",
        text: "In the mirror: 'WHAT IS REMEMBERED CANNOT BE LOST'. The rune stone was warm in your hand.",
      },
      radio: {
        title: "The frequency between stations",
        text: "The radio speaks in a voice made of paper: 'Four walls. Two shards. One memory. The rest is wallpaper.'",
      },
      gramophone: {
        title: "A melody with missing notes",
        text: "The record plays A, C, E, D. The fourth note falls off the edge of the disc.",
      },
      typewriter: {
        title: "The unfinished sentence",
        text: "The typewriter is still warm. 'You either can solve it or...' The rest of the page is blank.",
      },
      moon: {
        title: "The moon blinked",
        text: "Seven looks. The moon closed its eye and the window went briefly dark. Something in the wallpaper moved.",
      },
      runes: {
        title: "Four marks, one watcher",
        text: "One rune on each wall. When all four are seen, the room exhales. 'THE WALLS ARE LISTENING.'",
      },
      konami: {
        title: "The old code",
        text: "Up, up, down, down, left, right, left, right, B, A. The cube blinked, and for a moment the room was a game.",
      },
      lake: {
        title: "Ripple",
        text: "You typed LAKE. Somewhere behind the wallpaper, water moved.",
      },
      gallery: {
        title: "The gallery count",
        text: "Every piece has been seen. Nine frames, and the wall behind them is breathing.",
      },
      wanderer: {
        title: "The loop",
        text: "Doors, workshop, gallery, study. Four walls visited, and the room is a circle.",
      },
      projects: {
        title: "The corkboard",
        text: "Six dossiers read. Every project is a door with a light behind it.",
      },
      "last-word": {
        title: "The blank line",
        text: "You typed CAN'T. The typewriter stopped waiting.",
      },
      remember: {
        title: "The return",
        text: "After the ending: some rooms only open when someone remembers them.",
      },
      archivist: {
        title: "The keeper of files",
        text: "Ten documents, every back read. The archive has no more drawers to open.",
      },
    },

    memories: [
      {
        id: "first-step",
        title: "The First Step",
        text: "You entered the room.",
        secret: false,
        auto: true,
      },
      {
        id: "brass-key",
        title: "The Key",
        text: "Something was hidden behind the crooked frame.",
        secret: false,
      },
      {
        id: "drawer",
        title: "The Drawer",
        text: "The brass key found its keyhole. The first shard hummed.",
        secret: false,
      },
      {
        id: "timekeeper",
        title: "Timekeeper",
        text: "You set the study clock to 03:15. The mirror remembered.",
        secret: false,
      },
      {
        id: "mirror",
        title: "The Other Side",
        text: "The mirror gave you a rune and a sentence.",
        secret: false,
      },
      {
        id: "safe",
        title: "The Locked Wall",
        text: "4121 opened the safe. The second shard was inside.",
        secret: false,
      },
      {
        id: "radio",
        title: "Between Stations",
        text: "The radio told you the shape of the room.",
        secret: false,
      },
      {
        id: "gramophone",
        title: "The Missing Note",
        text: "You played the record to the end, and past it.",
        secret: false,
      },
      {
        id: "typewriter",
        title: "The Unfinished Sentence",
        text: "You read what was left in the typewriter.",
        secret: false,
      },
      {
        id: "moon",
        title: "Moonstruck",
        text: "You looked at the moon seven times. It looked back.",
        secret: true,
      },
      {
        id: "runes",
        title: "The Watcher",
        text: "All four wall runes found. The walls are listening.",
        secret: true,
      },
      {
        id: "konami",
        title: "The Old Code",
        text: "You remembered the code from another life.",
        secret: true,
      },
      {
        id: "fan",
        title: "The Still Fan",
        text: "You stopped the ceiling fan and found an eye behind it.",
        secret: true,
      },
      {
        id: "collector",
        title: "The Collector",
        text: "You looked at every piece in the gallery. The frames grew lighter.",
        secret: true,
      },
      {
        id: "wanderer",
        title: "The Wanderer",
        text: "You walked all four walls. The room learned your footsteps.",
        secret: true,
      },
      {
        id: "builder",
        title: "The Builder",
        text: "You opened every dossier. Six doors, one pair of hands.",
        secret: true,
      },
      {
        id: "sentence",
        title: "The Last Word",
        text: "You finished the typewriter's sentence. It was not afraid of you.",
        secret: true,
      },
      {
        id: "cube",
        title: "The Cube",
        text: "Two shards became one shape. The room leaned closer.",
        secret: false,
      },
      {
        id: "memory",
        title: "The Memory",
        text: "You found what the archive was missing.",
        secret: false,
      },
      {
        id: "return",
        title: "The Return",
        text: "You came back after remembering. The room was still here.",
        secret: true,
      },
      {
        id: "archivist",
        title: "The Archivist",
        text: "You opened every file in the archive. The paper remembers your hands.",
        secret: true,
      },
      {
        id: "completionist",
        title: "The Room Entirely",
        text: "Every clue, every corner. The room has no more shadows to keep.",
        secret: true,
      },
    ],

    runes: [
      { id: "rune-workshop", wall: 1, name: "Rune of making" },
      { id: "rune-gallery", wall: 2, name: "Rune of seeing" },
      { id: "rune-study", wall: 3, name: "Rune of remembering" },
      { id: "rune-ceiling", wall: "ceiling", name: "Rune of looking up" },
    ],

    ending: {
      lines: [
        "Every archive is a room.",
        "Every room is a memory.",
        "Every memory is a cube.",
        "You found mine.",
      ],
      title: "THE MEMORY",
      message:
        "I am Prakyath. I build small engines for large ideas: images, physics, robots, language, and the occasional room with four walls. Thank you for walking through the archive. If you are building something strange and difficult, I would like to hear about it.",
      afterword:
        "The cube is not a portfolio. It is a promise that the next version will be better.",
      secret:
        "Some rooms only open when someone remembers them. Type REMEMBER anywhere in this room.",
    },

    help: [
      "Move through the room with the arrows, WASD, or a swipe.",
      "Look at anything that seems out of place. The cursor changes over secrets.",
      "Keys: J journal · M sound · H help · F fullscreen · ESC close.",
      "Your progress is stored in this browser.",
    ],

    whispers: [
      "The wallpaper is breathing.",
      "You have been in this room longer than you think.",
      "The cube remembers you.",
      "One wall is not a wall.",
      "Turn around. Not yet.",
      "The fan is counting your steps.",
      "Something in the drawer wants to be found.",
      "The gate was never locked. It was only waiting.",
      "The mirror is a door that only opens inward.",
      "The radio is playing the space between songs.",
      "The moon has been at seven for a long time.",
      "Under the rug, the room keeps its other floor.",
    ],
  };

  window.CONTENT = CONTENT;
  window.CUBE_ICONS = ICONS;
})();
