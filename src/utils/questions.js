export const ieltsTopics = [
  {
    id: "tech_ai",
    title: "Technology & Artificial Intelligence",
    icon: "Cpu",
    difficulty: "Medium-Hard",
    description: "Discuss modern gadgets, the internet, and the rise of artificial intelligence in daily life.",
    part1: {
      introduction: "Now, in this first part, I'd like to ask you some questions about technology.",
      questions: [
        "Do you use technology a lot in your daily life?",
        "What is your favorite gadget or device, and why?",
        "How has the internet changed the way you study or work?",
        "Do you think older people find it difficult to use modern technology?"
      ]
    },
    part2: {
      introduction: "Now, I am going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you are going to say. You can make some notes if you wish.",
      cueCard: {
        title: "Describe a time when you used artificial intelligence (AI) to help you.",
        prompts: [
          "What AI tool or application you used",
          "When and why you decided to use it",
          "How exactly it helped you with your task",
          "And explain how you felt about the experience of using AI."
        ]
      }
    },
    part3: {
      introduction: "We've been talking about a time you used artificial intelligence, and I'd like to discuss with you one or two more general questions related to this.",
      questions: [
        "In what ways do you think artificial intelligence will change the future of work and jobs?",
        "Some people fear that AI might make human beings lazy. What is your opinion on this?",
        "Do you believe AI will eventually replace teachers in schools and universities? Why or why not?",
        "What ethical concerns should scientists address when developing highly advanced AI models?"
      ]
    }
  },
  {
    id: "hometown_travel",
    title: "Hometown & Travel",
    icon: "MapPin",
    difficulty: "Easy-Medium",
    description: "Talk about your hometown, your living environment, and travel experiences.",
    part1: {
      introduction: "First of all, let's talk about your hometown or the place where you live.",
      questions: [
        "Where is your hometown located?",
        "What do you like most about your hometown?",
        "Is it a good place for young people to live? Why?",
        "Do you prefer traveling by public transport or private vehicle?"
      ]
    },
    part2: {
      introduction: "Now, I am going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you are going to say. You can make some notes if you wish.",
      cueCard: {
        title: "Describe a memorable journey or trip you took in the past.",
        prompts: [
          "Where you went and who you traveled with",
          "How you traveled there",
          "What activities you did during the trip",
          "And explain why this journey was particularly memorable to you."
        ]
      }
    },
    part3: {
      introduction: "We've been talking about travel, and I'd like to discuss with you some broader questions related to tourism.",
      questions: [
        "Why do you think people like to travel to foreign countries?",
        "What are the benefits and drawbacks of tourism for local communities?",
        "Do you think environmental concerns will discourage people from flying as much in the future?",
        "How does traveling help in promoting international understanding and peace?"
      ]
    }
  },
  {
    id: "education_career",
    title: "Education & Career",
    icon: "GraduationCap",
    difficulty: "Medium",
    description: "Discuss your educational background, learning habits, and career aspirations.",
    part1: {
      introduction: "In this part, I would like to ask you some questions about your education or work.",
      questions: [
        "Are you studying or do you work?",
        "What is/was your favorite subject at school, and why?",
        "Do you think it's important to study science subjects?",
        "What skills do you think are most important for landing a good job today?"
      ]
    },
    part2: {
      introduction: "Now, I am going to give you a topic, and I'd like you to talk about it for one to two minutes. Before you talk, you'll have one minute to think about what you are going to say. You can make some notes if you wish.",
      cueCard: {
        title: "Describe a teacher who had a significant positive influence on you.",
        prompts: [
          "Who this teacher was and what they taught",
          "When you were in their class",
          "What special qualities made them a good teacher",
          "And explain how they influenced your learning or life choices."
        ]
      }
    },
    part3: {
      introduction: "We've been talking about teachers and learning, and I'd like to ask you a few more questions about education in general.",
      questions: [
        "What qualities make a truly effective teacher in the modern digital age?",
        "Do you think online learning will eventually replace traditional physical classrooms?",
        "Should higher education (university) be free for everyone? What are the economic arguments?",
        "How can schools better prepare children for the practical challenges of adult life?"
      ]
    }
  }
];

export const examiners = [
  {
    id: "sarah",
    name: "Dr. Sarah Jenkins",
    origin: "London, UK",
    accent: "British (RP)",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&auto=format&fit=crop&q=80",
    voiceName: "Google UK English Female",
    description: "Extremely professional, detailed examiner with over 10 years of IELTS experience. Speaks clearly with a classic British accent.",
    clipPath: "ellipse(7% 3.5% at 50% 61%)",
    mouthOrigin: "50% 61%"
  },
  {
    id: "david",
    name: "David Vance",
    origin: "New York, USA",
    accent: "American (General)",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=500&auto=format&fit=crop&q=80",
    voiceName: "Google US English",
    description: "Encouraging and energetic. Dr. Vance has a neutral American accent, focusing on communicative confidence and flow.",
    clipPath: "ellipse(6.5% 3% at 50.5% 59.5%)",
    mouthOrigin: "50.5% 59.5%"
  },
  {
    id: "emily",
    name: "Emily Howard",
    origin: "Sydney, Australia",
    accent: "Australian",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&auto=format&fit=crop&q=80",
    voiceName: "Google AU English Female",
    description: "Warm, friendly, yet strict on pronunciation. Emily helps candidates feel at ease while carefully evaluating natural speech.",
    clipPath: "ellipse(7% 3.5% at 49% 62%)",
    mouthOrigin: "49% 62%"
  }
];
