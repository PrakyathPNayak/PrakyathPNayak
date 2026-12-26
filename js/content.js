/* THE FOUR WALLS: content archive.
 * Every piece of personal data lives here. The rest of the mystery engine
 * reads from this file, so the room can be re-furnished without touching logic.
 */
(() => {
  "use strict";

  const CODES = window.CODES;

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
      cgpa: "9.04 / 10.00",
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
        repoUrl: "https://github.com/PrakyathPNayak/ambara",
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
        repoUrl: "https://github.com/nikhilr612/xpbdrs",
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
        repoUrl: "https://github.com/PrakyathPNayak/VR_WebApp",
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
        repoUrl: "https://github.com/nikhilr612/aiyou",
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
        repoUrl: "https://github.com/ProjectMalibulul/joduga",
        blurb:
          "A work in progress. Its blueprint is pinned to the board with one corner still curling.",
        description:
          "Joduga is still in the workshop: part experiment, part promise. The pinned note is intentionally sparse. Some memories have not happened yet.",
        highlights: ["Status: being written", "No spoilers in the archive"],
        whisper: "You can hear it breathing behind the corkboard.",
      },
    ],

    /* Documents: the resume, one file per entry. */
    archive: [
      {
        id: "skaas",
        title: "Software Engineering Intern",
        issuer: "SKaaS (Skill as a Service), Bengaluru",
        period: "June 2026 to July 2026",
        note: "A pipeline for data that did not want to agree.",
        points: [
          "Architected a high-throughput data pipeline unifying heterogeneous datasets via automated scrapers.",
          "Implemented HNSW vector indexing with multi-stage re-ranking, scaling semantic search to millions of records through REST microservices.",
        ],
      },
      {
        id: "pes-ta",
        title: "Teaching Assistant, Python and Systems Programming",
        issuer: "PES University, Bengaluru",
        period: "Sept 2025 to Dec 2025",
        note: "Other people's bugs, patiently.",
        points: [
          "Facilitated practical lab sessions for undergraduates, with guidance on Python and debugging strategies.",
          "Worked with faculty to revise curriculum materials.",
        ],
      },
      {
        id: "cie-intern",
        title: "Software Engineering Intern",
        issuer: "Center for Innovation and Entrepreneurship (CIE), Bengaluru",
        period: "June 2025 to July 2025",
        note: "The summer VRDistributed came alive.",
        points: [
          "Architected a low-latency remote rendering system in C++ with a Go orchestration layer: sub-100ms frame delivery, custom RPC over WebSockets.",
          "Built encrypted peer-to-peer streaming with hand-gesture controls, using Linux system calls for frame capture and I/O.",
          "Secured video over WebRTC with RSA-AES, designed for fault tolerance and cross-node failover.",
        ],
      },
      {
        id: "pes-degree",
        title: "B.Tech in Computer Science",
        issuer: "PES University, Bengaluru",
        period: "Aug 2023 to June 2027",
        note: "CGPA 9.04.",
        points: [
          "Operating Systems, DSA, Cloud Computing, Computer Networks, Software Engineering.",
          "Machine Learning, Generative AI and its Applications, Virtual and Augmented Reality.",
        ],
      },
      {
        id: "kps",
        title: "Higher Secondary (PU) in Science",
        issuer: "KPS Hiriadka, Udupi",
        period: "June 2021 to June 2023",
        note: "The first room, already lit.",
        points: ["Higher Secondary: 96.67%.", "SSLC: 96.68%."],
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

    /* THE STORY. See docs/story.md for the full version. Monsoon, 1986. V., a
     * night operator who has lost most of their sight, runs a late show from a
     * house with four walls. The power fails during the last broadcast. V. keeps
     * the signal alive by Morse and by touch, hides a primer and the lamp's word
     * in Braille, and leaves the reel in two halves. The chair is the listener,
     * and it is waiting for the next operator to finish the tape. */
    house: { doors: 3, jars: 4, lanterns: 2 },

    items: {
      matchbox: {
        name: "Matchbox",
        icon: ICONS.match,
        description: "Damp cardboard, one dry match. The label is a moth with its eyes open.",
      },
      "brass-key": {
        name: "Brass key",
        icon: ICONS.key,
        description:
          "Small and cold. The bow is cut like a moth. It is a desk key, not a door key.",
      },
      "old-photo": {
        name: "Photograph",
        icon: ICONS.photo,
        image: true,
        description:
          "The study, taken from behind whoever was typing. There is a chair in the corner of it, which is an ordinary chair, and that is worse.",
      },
      "rune-stone": {
        name: "Glass fuse",
        icon: ICONS.fuse,
        description:
          "A radio fuse, still good. It is warm, as if it has just come out of something that was running.",
      },
      "shard-one": {
        name: "Reel, first half",
        icon: ICONS.reel,
        description:
          "Half a tape reel, snapped clean down the middle. The tape on it is not cut. Label: A SHINY CUBE · NIGHT BROADCAST · 1 of",
      },
      "shard-two": {
        name: "Reel, second half",
        icon: ICONS.reelTwo,
        description:
          "The other half. Its label is torn: 1 · DO NOT PLAY TO THE END. The loose ends of tape reach toward the first half.",
      },
      cube: {
        name: "The last broadcast",
        icon: ICONS.tape,
        description: "One reel, whole again. The counter reads 00:00 and has stopped moving.",
      },
    },

    clues: {
      frame: {
        title: "Note behind the frame",
        text: "“The first lesson is the alphabet with the dots, the one you can feel. The second is the lamp. I have written the lamp's word on the shelf, where a blind hand looks first. Keep the reel in two halves until you can hear the end. V.”",
      },
      primer: {
        title: "The primer",
        text: "“a to j, in the order I taught you. k to t are the same cells with dot three added. u, v, x, y and z are a to e with dots three and six added. w will not follow the rule. It never did.”",
        html: `<p>A Braille primer, folded in the frame. The first ten letters are set out in full:</p>${CODES.brailleChartHTML("abcdefghij".split(""))}<p class="primer-rule">“a to j, in the order I taught you. k to t are the same cells with dot three added. u, v, x, y and z are a to e with dots three and six added. w will not follow the rule. It never did.”</p>`,
      },
      jars: {
        title: "The word on the shelf",
        text: "Four labels, four cells. Read in order, left to right, they spell the word the operator used for the lamp. It is also the key to anything the operator enciphered.",
      },
      typewriter: {
        title: "The operator's last page",
        text: `“It only moves when the picture cuts.” The line is enciphered with the lamp's word, repeated letter by letter. The cipher reads ${CODES.ANSWERS.cipherText}.`,
      },
      photo: {
        title: "The minute",
        text: "The chair in the photograph is occupied. The clock in it is still running, and it does not agree with the clock on the wall. Set the wall to the picture, not the picture to the wall.",
      },
      clock: {
        title: "The minute it happened",
        text: "The photograph and the clock agree now. Whatever came in, came in then. The mirror has caught up.",
      },
      mirror: {
        title: "What the reflection held",
        text: "It was holding a fuse. It let you have it, which is not the same as giving it to you.",
      },
      radio: {
        title: "Station identification",
        text: `“${CODES.ANSWERS.message}.” Count each thing in the order it was sent. The numbers are the lock, and the order is the key.`,
      },
      safe: {
        title: "HOW MANY?",
        text: "The gate poster shows four things from this house: doors, jars, frames, lanterns. Each has an empty box beneath it. Counting is easy. The order is on the radio.",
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
        text: "You put the word in the blank. The carriage returned by itself, which it had never done for anyone else.",
      },
      remember: {
        title: "Rewind",
        text: "After the end: some tapes only play for people who have already seen them.",
      },
      archivist: {
        title: "The keeper of files",
        text: "Five documents, every back read. The folder is lighter than its contents.",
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
        id: "primer",
        title: "Folded Dots",
        text: "The frame hid a primer for the blind, and a key.",
        secret: false,
      },
      {
        id: "jars",
        title: "The Word on the Shelf",
        text: "Four cells, read in order. The shelf was spelling something.",
        secret: false,
      },
      {
        id: "brass-key",
        title: "Behind the Picture",
        text: "The operator hid a key where a tidy person would find it.",
        secret: false,
      },
      {
        id: "typewriter",
        title: "The Last Page",
        text: "You deciphered the operator's line and typed what it meant.",
        secret: false,
      },
      {
        id: "photo",
        title: "The Chair in the Picture",
        text: "You stood the picture up and looked at it until it looked back.",
        secret: false,
      },
      {
        id: "timekeeper",
        title: "The Minute It Happened",
        text: "You set the clock to the minute the picture kept.",
        secret: false,
      },
      {
        id: "mirror",
        title: "A Late Reflection",
        text: "You took something out of its hand.",
        secret: false,
      },
      {
        id: "radio",
        title: "Station Identification",
        text: "You keyed back what the radio was saying, and it stopped asking.",
        secret: false,
      },
      {
        id: "safe",
        title: "Count the House",
        text: "You counted the doors, the jars, the frames and the lanterns, in the order you were given.",
        secret: false,
      },
      {
        id: "drawer",
        title: "First Half",
        text: "The desk gave up half a reel.",
        secret: false,
      },
      {
        id: "gramophone",
        title: "Room Tone",
        text: "You listened to an empty room until it was not empty.",
        secret: false,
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
        text: "You put the operator's last word in the blank. It was not afraid of you.",
        secret: true,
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
        "The operator says good night to the lens, by feel, the way V. always did.",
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
      "Look closely, count, and read. Nothing here is decoration, and no answer is written down for you.",
      "Click something in your pockets to highlight it and hear what it is. A picture can be stood on the easel in the gallery.",
      "The telegraph key takes a press for a dot and a hold for a dash. Space keys it; Enter ends a letter; / ends a word.",
      "Keys: J journal · M sound · H help · F fullscreen · ESC close.",
      "Your progress is stored in this browser.",
    ],

    whispers: [
      "The wallpaper has its eyes open.",
      "The dots are raised. Run a finger over them.",
      "You have been in this room longer than the tape is.",
      "Wood creaks. You are standing still.",
      "Turn around. Not yet.",
      "Short is a dot. Long is a dash. The room knows the difference.",
      "How many chairs were there when you came in?",
      "The gate was never locked. It was counting.",
      "Your reflection blinked second.",
      "The rain stops for exactly one frame.",
      "Somebody left their sandals at the door. They are wet.",
      "Somewhere in the walls, a telegraph key is waiting for a hand.",
      "Do not let the lamp go out.",
    ],
  };

  window.CONTENT = CONTENT;
  window.CUBE_ICONS = ICONS;
})();
