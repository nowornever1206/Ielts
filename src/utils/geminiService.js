/**
 * Service to handle grading of IELTS Speaking responses using either the Gemini API
 * or a highly realistic local rule-based grading fallback.
 */

// List of common filler words to analyze in the fallback
const FILLER_WORDS = ['um', 'uh', 'ah', 'like', 'you know', 'actually', 'basically', 'sort of', 'kind of', 'well'];

/**
 * Analyzes the transcript locally to generate a detailed report when no API key is provided.
 */
function generateLocalMockFeedback(topic, answers) {
  let totalWords = 0;
  let fillerCount = 0;
  let responseCount = 0;
  let totalLength = 0;

  // Process transcripts
  const parsedAnswers = Object.entries(answers).map(([qId, text]) => {
    responseCount++;
    const cleanText = text.trim();
    const words = cleanText.split(/\s+/).filter(w => w.length > 0);
    totalWords += words.length;
    totalLength += cleanText.length;

    // Count fillers
    words.forEach(w => {
      if (FILLER_WORDS.includes(w.toLowerCase())) {
        fillerCount++;
      }
    });

    return {
      questionId: qId,
      text: cleanText,
      wordCount: words.length
    };
  });

  const avgWordsPerAnswer = responseCount > 0 ? Math.round(totalWords / responseCount) : 0;
  const fillerRatio = totalWords > 0 ? (fillerCount / totalWords) * 100 : 0;

  // Calculate simulated band scores based on volume and filler usage
  let fcScore = 6.0; // Fluency & Coherence
  let lrScore = 6.0; // Lexical Resource
  let graScore = 6.0; // Grammatical Range
  let prScore = 6.5; // Pronunciation (constant default for mock)

  if (totalWords > 300) {
    fcScore += 0.5;
    lrScore += 0.5;
  }
  if (totalWords > 600) {
    fcScore += 0.5;
    graScore += 0.5;
  }
  if (fillerRatio < 3) {
    fcScore += 0.5;
  } else if (fillerRatio > 8) {
    fcScore -= 0.5;
  }

  // Cap at 9.0 and bottom at 4.0
  fcScore = Math.max(4.0, Math.min(9.0, Math.round(fcScore * 2) / 2));
  lrScore = Math.max(4.0, Math.min(9.0, Math.round(lrScore * 2) / 2));
  graScore = Math.max(4.0, Math.min(9.0, Math.round(graScore * 2) / 2));
  prScore = Math.max(4.0, Math.min(9.0, Math.round(prScore * 2) / 2));

  const overallScore = Math.round(((fcScore + lrScore + graScore + prScore) / 4) * 2) / 2;

  // Predefined grammar and vocabulary upgrade suggestions depending on topic
  let grammarCorrections = [
    {
      original: "I am study English since two years.",
      corrected: "I have been studying English for two years.",
      explanation: "Use present perfect continuous for an action that started in the past and continues in the present, and use 'for' instead of 'since' with durations."
    },
    {
      original: "It make me feel happy when I go there.",
      corrected: "It makes me feel happy when I go there.",
      explanation: "Third-person singular subjects ('It') require verbs ending in 's' ('makes')."
    }
  ];

  let vocabularyUpgrades = [
    {
      original: "good / nice",
      upgraded: "exceptional / superb / beneficial",
      context: "Instead of saying 'it's a good place', say 'it's an exceptionally beneficial environment'."
    },
    {
      original: "very important",
      upgraded: "crucial / paramount / indispensable",
      context: "Instead of 'very important skill', use 'paramount skill' or 'indispensable asset'."
    },
    {
      original: "use technology",
      upgraded: "incorporate digital tools / leverage cutting-edge technology",
      context: "Enhances lexical resource score from Band 6 vocabulary to Band 8."
    }
  ];

  let topicModelAnswer = "For Part 2, a strong response should utilize logical connectors (e.g., 'Moving on to...', 'Regarding...', 'As a consequence...'). To achieve a higher score, try to structure your answer chronologically and use advanced adjectives. For instance, instead of saying 'the AI was fast', say 'the AI application processed my query with remarkable efficiency, delivering near-instantaneous results.'";

  return {
    overallBand: overallScore.toFixed(1),
    criteria: {
      fluency: {
        score: fcScore.toFixed(1),
        feedback: fillerRatio > 6
          ? "You spoke with a reasonable flow, but had frequent hesitations and filler words (like 'um', 'like'). Try to practice speaking in full phrases and pausing silently instead of using fillers."
          : "Good speech rate and flow. You connected your sentences logically and had minimal self-correction or search for words."
      },
      lexical: {
        score: lrScore.toFixed(1),
        feedback: totalWords < 250
          ? "Your vocabulary is sufficient for simple topics, but somewhat repetitive. To hit Band 7 or higher, you need to use less common idiomatic vocabulary and precise synonyms."
          : "You demonstrated a wide range of vocabulary, successfully paraphrasing and using topic-specific vocabulary (e.g., related to " + topic.title + ")."
      },
      grammar: {
        score: graScore.toFixed(1),
        feedback: "You mostly used simple sentence structures accurately. To improve, try incorporating more complex clauses (conditionals, relative clauses) and check subject-verb agreements."
      },
      pronunciation: {
        score: prScore.toFixed(1),
        feedback: "Your words were clearly spoken. Some small issues with intonation, but easy to understand throughout. Practice shifting stress appropriately in multi-syllable words."
      }
    },
    grammarCorrections,
    vocabularyUpgrades,
    modelAnswer: topicModelAnswer,
    wordCount: totalWords,
    fillerWordsDetected: fillerCount,
    isMock: true
  };
}

/**
 * Calls the Gemini API to grade the IELTS speaking session.
 */
export async function evaluateSpeakingSession(apiKey, topic, examiner, answers) {
  if (!apiKey) {
    // Wait briefly to simulate API delay for a natural UI feeling
    await new Promise(resolve => setTimeout(resolve, 2000));
    return generateLocalMockFeedback(topic, answers);
  }

  // Format the speaking transcript for the prompt
  let transcriptPrompt = `IELTS SPEAKING TEST TRANSCRIPT\n`;
  transcriptPrompt += `Topic: ${topic.title}\n`;
  transcriptPrompt += `Examiner: ${examiner.name} (${examiner.accent} Accent)\n\n`;

  Object.entries(answers).forEach(([qKey, answerText]) => {
    let questionText = "";
    if (qKey.startsWith("p1_")) {
      const idx = parseInt(qKey.split("_")[1]);
      questionText = topic.part1.questions[idx];
      transcriptPrompt += `[Part 1] Question: ${questionText}\nCandidate Answer: "${answerText}"\n\n`;
    } else if (qKey === "p2") {
      transcriptPrompt += `[Part 2 Cue Card] Topic: ${topic.part2.cueCard.title}\nCandidate Answer: "${answerText}"\n\n`;
    } else if (qKey.startsWith("p3_")) {
      const idx = parseInt(qKey.split("_")[1]);
      questionText = topic.part3.questions[idx];
      transcriptPrompt += `[Part 3] Question: ${questionText}\nCandidate Answer: "${answerText}"\n\n`;
    }
  });

  const prompt = `
You are an expert, certified IELTS Speaking Examiner. Your job is to strictly and constructively grade a candidate's speaking exam transcript.
Here is the speaking transcript from the candidate:

${transcriptPrompt}

Please evaluate the candidate's speech against the official 4 IELTS Speaking Band Descriptors:
1. Fluency and Coherence (FC)
2. Lexical Resource (LR)
3. Grammatical Range and Accuracy (GRA)
4. Pronunciation (PR) - note: evaluate pronunciation based on transcript grammar flow, pauses indicated, and phonetic patterns visible in speech recognition.

You MUST respond ONLY with a valid JSON object matching the following structure exactly, without markdown code fences or other text wrapper:
{
  "overallBand": "score (e.g. 6.5)",
  "criteria": {
    "fluency": {
      "score": "score (e.g. 6.5)",
      "feedback": "detailed feedback on fluency, speech speed, connectors, self-correction"
    },
    "lexical": {
      "score": "score (e.g. 7.0)",
      "feedback": "detailed feedback on range of vocabulary, precise usage, idioms, paraphrasing"
    },
    "grammar": {
      "score": "score (e.g. 6.0)",
      "feedback": "detailed feedback on sentence structures (simple vs complex), tenses, error frequency"
    },
    "pronunciation": {
      "score": "score (e.g. 6.5)",
      "feedback": "detailed feedback on clear speech, rhythm, stress, and general intelligibility based on transcript syntax"
    }
  },
  "grammarCorrections": [
    {
      "original": "exact sentence from candidate containing an error",
      "corrected": "corrected version of the sentence",
      "explanation": "concise explanation of the grammatical error and correction rule"
    }
  ],
  "vocabularyUpgrades": [
    {
      "original": "simple word/phrase used by candidate (e.g. 'good')",
      "upgraded": "advanced synonyms or idioms (e.g. 'exceptional', 'of paramount importance')",
      "context": "sentence context showing how they can use it"
    }
  ],
  "modelAnswer": "Provide a high-quality (Band 8.5+) sample response for the Part 2 Cue Card topic, showing how to structure it using advanced discourse markers and complex vocabulary.",
  "wordCount": 123,
  "fillerWordsDetected": 4,
  "isMock": false
}

Keep all texts concise, encouraging, and highly professional. Ensure your feedback is tailored exactly to the candidate's transcripts. Do not wrap the JSON output in markdown blocks (like \`\`\`json ... \`\`\`).
`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.candidates[0].content.parts[0].text;
    
    // Parse JSON
    return JSON.parse(responseText);
  } catch (error) {
    console.error("Gemini API evaluation failed. Falling back to local grading.", error);
    // Fallback to local grading
    return generateLocalMockFeedback(topic, answers);
  }
}
