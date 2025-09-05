let score = 0;
let totalQuestions = 0;
let playerName = "";

document.getElementById("start-btn").addEventListener("click", async () => {
  playerName = document.getElementById("name-input").value.trim();
  const topic = document.getElementById("topic-input").value.trim();
  const quizDiv = document.getElementById("quiz");
  const resultDiv = document.getElementById("result");

  if (!playerName) {
    quizDiv.innerHTML = "<p style='color:red;'>⚠️ Please enter your name first.</p>";
    return;
  }
  if (!topic) {
    quizDiv.innerHTML = "<p style='color:red;'>⚠️ Please enter a topic first.</p>";
    return;
  }

  score = 0; // reset score
  totalQuestions = 0;

  quizDiv.innerHTML = "<p>🔄 Generating quiz, please wait...</p>";
  resultDiv.innerText = "";

  try {
    const res = await fetch(`/quiz?topic=${encodeURIComponent(topic)}`);
    if (!res.ok) throw new Error(`Server error: ${res.status} ${res.statusText}`);
    const data = await res.json();

    if (!data.questions || !Array.isArray(data.questions)) throw new Error("Invalid quiz format received.");

    quizDiv.innerHTML = "";
    totalQuestions = data.questions.length;

    data.questions.forEach((q, i) => {
      const questionEl = document.createElement("div");
      questionEl.classList.add("question-block");
      questionEl.innerHTML = `<p><b>Q${i + 1}: ${q.question}</b></p>`;

      q.options.forEach((opt, j) => {
        const btn = document.createElement("button");
        btn.textContent = opt;

        btn.onclick = () => {
          const isCorrect = j === q.answerIndex;
          if (isCorrect) score++;

          resultDiv.innerText = isCorrect
            ? "✅ Correct!"
            : `❌ Wrong! Correct: ${q.options[q.answerIndex]}`;

          // Disable buttons after answering
          questionEl.querySelectorAll("button").forEach(b => b.disabled = true);

          // If all questions answered -> save score
          if (document.querySelectorAll(".question-block button:not([disabled])").length === 0) {
            saveScore(playerName, score);
          }
        };

        questionEl.appendChild(btn);
      });

      quizDiv.appendChild(questionEl);
    });
  } catch (err) {
    console.error("Error loading quiz:", err.message);
    quizDiv.innerHTML = `<p style="color:red;">⚠️ Could not load quiz: ${err.message}</p>`;
  }
});

async function saveScore(playerName, score) {
  try {
    const res = await fetch("/save-score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName, score })
    });

    if (!res.ok) throw new Error("Failed to save score");

    const data = await res.json();
    document.getElementById("result").innerText =
      `🏆 Quiz finished! ${playerName}, your score: ${score}/${totalQuestions}. 
       Your best score so far: ${data.score}`;
  } catch (err) {
    console.error("Error saving score:", err.message);
    document.getElementById("result").innerText = "⚠️ Failed to save score.";
  }
}