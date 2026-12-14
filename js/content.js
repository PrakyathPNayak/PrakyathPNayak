/* THE FOUR WALLS: content archive.
 * Every piece of personal data lives here. The rest of the mystery engine
 * reads from this file, so the room can be re-furnished without touching logic.
 */
(() => {
  "use strict";

  const ICONS = {
    reel: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4a12 12 0 1 0 0 24l-2-5 4-4-4-5 4-5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="10" cy="12" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="10" cy="20" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
    reelTwo: `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4a12 12 0 1 1 0 24l-2-5 4-4-4-5 4-5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="22" cy="12" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="22" cy="20" r="2.3" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
    fuse: `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="11" width="7" height="10" rx="1" fill="currentColor" opacity=".75"/><rect x="22" y="11" width="7" height="10" rx="1" fill="currentColor" opacity=".75"/><path d="M10 12h12M10 20h12M10 16q3-4 6 0t6 0" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`,
    tape: `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="16" cy="16" r="3" fill="currentColor"/><circle cx="16" cy="8.6" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="9.6" cy="19.7" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="22.4" cy="19.7" r="2.4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`,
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
        note: "A receipt from the gate. Nothing on it adds up to the number you need.",
        detail:
          "The receipt was folded in thirds. I have looked at it twice, and the total is different each time.",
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

    /* THE STORY. Monsoon, 1986. A night operator at a small relay station taped
     * one last broadcast in this house. The power failed before the end, so the
     * tape never stopped. The room has been replaying that night ever since, and
     * each time there is one more chair in it than there should be. */
    items: {
      matchbox: {
        name: "Matchbox",
        icon: ICONS.match,
        description: "Damp cardboard, one dry match. The label is a moth with open eyes.",
        lore: "Found behind the jars. Somebody saved the last one.",
        use: "There is a lamp in the study that has been out for a long time.",
      },
      "brass-key": {
        name: "Brass key",
        icon: ICONS.key,
        description: "Small, cold, and heavier than it looks. The bow is cut like a moth.",
        lore: "Found behind the crooked frame, where the operator hid it from the sitter.",
        use: "It is a desk key, not a door key.",
      },
      "old-photo": {
        name: "Photograph",
        icon: ICONS.photo,
        description:
          "The study, taken from behind whoever was typing. The lamp is lit. The clock is running.",
        lore: "On the back, in pencil: “the minute before. look at the wall, not at the chair.”",
        use: "The clock in the picture does not agree with the clock on the wall.",
        photo: true,
      },
      "rune-stone": {
        name: "Glass fuse",
        icon: ICONS.fuse,
        description: "A radio fuse, still good. It is warm, as if it had just been taken out.",
        lore: "The reflection was holding it. Now you are.",
        use: "Something in the workshop hums but does not speak.",
      },
      "shard-one": {
        name: "Reel, first half",
        icon: ICONS.reel,
        description: "Half a tape reel, snapped clean down the middle. The tape on it is not cut.",
        lore: "Locked in the desk. Label: A SHINY CUBE · NIGHT BROADCAST · 1 of",
        use: "It needs its other half, and something to play it on.",
      },
      "shard-two": {
        name: "Reel, second half",
        icon: ICONS.reelTwo,
        description: "The other half. Held near the first, the loose ends of tape reach out.",
        lore: "Locked in the wall. Label: 1 · DO NOT PLAY TO THE END",
        use: "It needs its other half, and something to play it on.",
      },
      cube: {
        name: "The last broadcast",
        icon: ICONS.tape,
        description: "One reel, whole again. The counter reads 00:00 and has stopped moving.",
        lore: "The night is over. It only needed somebody to watch it finish.",
        use: "It has already been played. It remembers you watching.",
      },
    },

    clues: {
      frame: {
        title: "Note behind the frame",
        text: "“I have locked the first half in the desk and the second half in the wall. If it cannot find the tape it cannot sit down. Keep the lamp lit. V., night operator.”",
      },
      typewriter: {
        title: "The operator's last page",
        text: "“It only moves when the picture cuts. The room went dark for one minute and when the light came back there was another chair.” A photograph was caught in the roller.",
      },
      clock: {
        title: "The minute it happened",
        text: "The photograph and the clock agree now. Whatever came in, came in then. The mirror has caught up.",
      },
      mirror: {
        title: "What the reflection held",
        text: "It was holding a fuse. It let you have it, which is not the same as giving it to you.",
      },
      safe: {
        title: "HOW MANY?",
        text: "The gate poster shows four things from this house: a door, a frame, a jar, a lantern. Each has an empty box beneath it. Counting is easy. The order is not on the poster.",
      },
      radio: {
        title: "Station identification",
        text: "“First the lanterns, so it can see. Then the jars. Then every picture on the red wall. The doors last. Always the doors last.”",
      },
      gramophone: {
        title: "Room tone",
        text: "The record is a recording of this room with nobody in it. At the end, very faintly, wood creaks. Somebody has sat down.",
      },
      chair: {
        title: "One chair too many",
        text: "Cane back, teak frame, a moth on the crest. It is never where you last saw it. Nobody here remembers buying it.",
      },
      moon: {
        title: "The moon blinked",
        text: "Seven looks. The moon closed its eye, and for a second the window was a switched-off screen.",
      },
      runes: {
        title: "Four tracking marks",
        text: "A mark on each wall and one overhead, the way an operator marks a set. They all point at the place where the chair goes.",
      },
      konami: {
        title: "The old code",
        text: "Up, up, down, down, left, right, left, right, B, A. The tape skipped, and for a moment you could see the edge of the set.",
      },
      static: {
        title: "Dead air",
        text: "You typed STATIC. Every moth on the wallpaper turned its wings toward you.",
      },
      gallery: {
        title: "The red wall",
        text: "You have looked at every picture. One of them looked away first.",
      },
      wanderer: {
        title: "The loop",
        text: "Doors, workshop, gallery, study, doors. The room is a reel.",
      },
      projects: {
        title: "The corkboard",
        text: "Six dossiers read. This is what the operator's successor has been building in the dark.",
      },
      "last-word": {
        title: "The blank line",
        text: "You finished the sentence. The typewriter carriage returned by itself.",
      },
      remember: {
        title: "Rewind",
        text: "After the end: some tapes only play for people who have already seen them.",
      },
      archivist: {
        title: "The keeper of files",
        text: "Ten documents, every back read. The folder is lighter than its contents.",
      },
    },

    memories: [
      {
        id: "first-step",
        title: "Recording",
        text: "You came in out of the rain. A red light came on somewhere.",
        secret: false,
        auto: true,
      },
      {
        id: "brass-key",
        title: "Behind the Picture",
        text: "The operator hid a key where a tidy person would find it.",
        secret: false,
      },
      {
        id: "drawer",
        title: "First Half",
        text: "The desk gave up half a reel.",
        secret: false,
      },
      {
        id: "timekeeper",
        title: "The Minute It Happened",
        text: "You set the clock to the photograph.",
        secret: false,
      },
      {
        id: "mirror",
        title: "A Late Reflection",
        text: "You took something out of its hand.",
        secret: false,
      },
      {
        id: "safe",
        title: "Second Half",
        text: "You counted the house, and the wall opened.",
        secret: false,
      },
      {
        id: "radio",
        title: "Station Identification",
        text: "You gave the radio its voice back.",
        secret: false,
      },
      {
        id: "gramophone",
        title: "Room Tone",
        text: "You listened to an empty room until it was not empty.",
        secret: false,
      },
      {
        id: "typewriter",
        title: "The Last Page",
        text: "You read what the operator was typing.",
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
        title: "Tracking Marks",
        text: "You found all four marks, and what they point at.",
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
        text: "You stopped the fan. Something had been using the noise.",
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
        title: "The Loop",
        text: "You walked all four walls and came back to the start.",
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
        title: "Spliced",
        text: "Two halves, one tape.",
        secret: false,
      },
      {
        id: "memory",
        title: "End of Tape",
        text: "You watched it to the end. Nobody had before.",
        secret: false,
      },
      {
        id: "return",
        title: "Rewind",
        text: "You came back after the end.",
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
        title: "Dead Air",
        text: "Every clue, every corner. There is nothing left on the tape.",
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
        "The tape runs. The rain on it is tonight's rain.",
        "The operator looks into the lens and says good night.",
        "Behind the camera, a chair scrapes back.",
        "Somebody gets up, and goes home.",
      ],
      title: "END OF TAPE",
      message:
        "I am Prakyath. I build small engines for large ideas: images, physics, robots, language, and the occasional room with four walls. Thank you for walking through the archive. If you are building something strange and difficult, I would like to hear about it.",
      afterword:
        "Recorded on location in a room with four walls. No chairs were owned by the production.",
      secret:
        "Some tapes only play for people who have already seen them. Type REMEMBER anywhere in this room.",
    },

    help: [
      "Move through the room with the arrows, WASD, or a swipe.",
      "Look closely, and count things. Nothing here is decoration, and no answer is written down for you.",
      "Keys: J journal · M sound · H help · F fullscreen · ESC close.",
      "Your progress is stored in this browser.",
    ],

    whispers: [
      "The wallpaper has its eyes open.",
      "It only moves when the picture cuts.",
      "You have been in this room longer than the tape is.",
      "Wood creaks. You are standing still.",
      "Turn around. Not yet.",
      "The fan is covering another sound.",
      "How many chairs were there when you came in?",
      "The gate was never locked. It was counting.",
      "Your reflection blinked second.",
      "The rain stops for exactly one frame.",
      "Somebody left their sandals at the door. They are wet.",
      "Do not let the lamp go out.",
    ],
  };

  window.CONTENT = CONTENT;
  window.CUBE_ICONS = ICONS;
})();
