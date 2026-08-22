
import { useEffect, useState } from "react";
import CodeEditor from "./components/CodeEditor";

type HistoryItem = {
  id: number;
  code: string;
  language: string;
  explanation: any;
  date: string;
};

function App() {
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [explanation, setExplanation] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // =========================================================
  // LOAD HISTORY
  // =========================================================

  useEffect(() => {
    const saved = localStorage.getItem("codemind_history");

    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch {
        setHistory([]);
      }
    }
  }, []);

  // =========================================================
  // SAVE HISTORY
  // =========================================================

  const saveToHistory = (
    newCode: string,
    newLanguage: string,
    newExplanation: any
  ) => {
    const item: HistoryItem = {
      id: Date.now(),
      code: newCode,
      language: newLanguage,
      explanation: newExplanation,
      date: new Date().toLocaleString(),
    };

    const updated = [item, ...history];

    setHistory(updated);

    localStorage.setItem(
      "codemind_history",
      JSON.stringify(updated)
    );
  };

  // =========================================================
  // DELETE ONE HISTORY ITEM
  // =========================================================

  const deleteHistory = (id: number) => {
    const updated = history.filter((item) => item.id !== id);

    setHistory(updated);

    localStorage.setItem(
      "codemind_history",
      JSON.stringify(updated)
    );
  };

  // =========================================================
  // CLEAR HISTORY
  // =========================================================

  const clearHistory = () => {
    setHistory([]);

    localStorage.removeItem("codemind_history");
  };

  // =========================================================
  // LOAD HISTORY ITEM
  // =========================================================

  const loadHistory = (item: HistoryItem) => {
    setCode(item.code);
    setLanguage(item.language);
    setExplanation(item.explanation);

    setShowHistory(false);
  };

  // =========================================================
  // EXPLAIN CODE
  // =========================================================

  const explainCode = async () => {
    if (!code.trim()) {
      setExplanation({
        overview: "Please enter some code first.",
        logic: [],
        line_by_line: [],
        issues: [],
        improvements: [],
        complexity: {
          time: "—",
          space: "—",
          explanation: "",
        },
      });

      return;
    }

    setLoading(true);
    setExplanation(null);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/explain",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            code,
            language,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Backend request failed");
      }

      const data = await response.json();

      console.log("FULL BACKEND RESPONSE:", data);

      /*
       * Your backend returns:
       *
       * {
       *   analysis: {
       *      overview,
       *      logic,
       *      line_by_line,
       *      issues,
       *      improvements,
       *      complexity
       *   },
       *   code,
       *   language
       * }
       */

      const result = data.analysis ?? data;

      setExplanation(result);

      saveToHistory(code, language, result);
    } catch (error) {
      console.error(error);

      setExplanation({
        overview:
          "Could not connect to the backend. Make sure FastAPI is running on port 8000.",
        logic: [],
        line_by_line: [],
        issues: [],
        improvements: [],
        complexity: {
          time: "—",
          space: "—",
          explanation: "",
        },
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // CTRL + ENTER
  // =========================================================

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        event.ctrlKey &&
        event.key === "Enter"
      ) {
        event.preventDefault();
        explainCode();
      }
    };

    window.addEventListener(
      "keydown",
      handleShortcut
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleShortcut
      );
    };
  });

  // =========================================================
  // RENDER EXPLANATION
  // =========================================================

  const renderExplanation = () => {
    if (!explanation) {
      return (
        <div className="empty-analysis">
          <div className="empty-icon">✦</div>

          <h2>Ready when you are</h2>

          <p>
            Add some code on the left and click
            <strong> Explain Code </strong>
            to begin.
          </p>
        </div>
      );
    }

    if (loading) {
      return (
        <div className="empty-analysis">
          <div className="empty-icon">⟳</div>

          <h2>Gemini is analyzing your code...</h2>

          <p>
            Understanding your logic and generating
            a detailed explanation.
          </p>
        </div>
      );
    }

    const analysis = explanation;

    return (
      <div className="analysis-results">

        {/* OVERVIEW */}

        {analysis.overview && (
          <div className="result-section">
            <div className="result-title">
              ✦ Overview
            </div>

            <div className="result-text">
              {analysis.overview}
            </div>
          </div>
        )}

        {/* LOGIC */}

        {analysis.logic?.length > 0 && (
          <div className="result-section">
            <div className="result-title">
              ◈ Logic
            </div>

            <ol className="logic-list">
              {analysis.logic.map(
                (item: string, index: number) => (
                  <li key={index}>
                    {item}
                  </li>
                )
              )}
            </ol>
          </div>
        )}

        {/* LINE BY LINE */}

        {analysis.line_by_line?.length > 0 && (
          <div className="result-section">
            <div className="result-title">
              </> Line-by-Line
            </div>

            <div className="line-analysis">
              {analysis.line_by_line.map(
                (item: any, index: number) => (
                  <div
                    className="line-analysis-item"
                    key={index}
                  >
                    <div className="line-number">
                      {item.line}
                    </div>

                    <div className="line-content">
                      <code>
                        {item.code}
                      </code>

                      <p>
                        {item.explanation}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* ISSUES */}

        {analysis.issues?.length > 0 && (
          <div className="result-section">
            <div className="result-title">
              ⚠ Issues
            </div>

            <div className="issues-list">
              {analysis.issues.map(
                (issue: any, index: number) => (
                  <div
                    className="issue-card"
                    key={index}
                  >
                    <div className="issue-severity">
                      {issue.severity}
                    </div>

                    <div>
                      <strong>
                        {issue.title}
                      </strong>

                      <p>
                        {issue.description}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {/* IMPROVEMENTS */}

        {analysis.improvements?.length > 0 && (
          <div className="result-section">
            <div className="result-title">
              ✧ Improvements
            </div>

            <ul className="improvement-list">
              {analysis.improvements.map(
                (
                  improvement: string,
                  index: number
                ) => (
                  <li key={index}>
                    {improvement}
                  </li>
                )
              )}
            </ul>
          </div>
        )}

        {/* COMPLEXITY */}

        {analysis.complexity && (
          <div className="result-section">
            <div className="result-title">
              ⚡ Complexity
            </div>

            <div className="complexity-grid">

              <div className="complexity-card">
                <span>Time</span>
                <strong>
                  {analysis.complexity.time}
                </strong>
              </div>

              <div className="complexity-card">
                <span>Space</span>
                <strong>
                  {analysis.complexity.space}
                </strong>
              </div>

            </div>

            {analysis.complexity.explanation && (
              <p className="complexity-description">
                {analysis.complexity.explanation}
              </p>
            )}
          </div>
        )}

      </div>
    );
  };

  // =========================================================
  // MAIN UI
  // =========================================================

  return (
    <div className="app">

      {/* =========================
          NAVBAR
      ========================= */}

      <header className="navbar">

        <div className="brand">

          <div className="brand-icon">
            ✦
          </div>

          <div>
            <div className="brand-name">
              CodeMind
            </div>

            <div className="brand-subtitle">
              AI Code Explainer
            </div>
          </div>

        </div>


        <nav className="nav-links">

          <button
            onClick={() =>
              setShowHistory(true)
            }
          >
            History
          </button>

          <button>
            Settings
          </button>

          <div className="status">
            <span className="status-dot"></span>
            AI Ready
          </div>

        </nav>

      </header>


      {/* =========================
          MAIN
      ========================= */}

      <main className="main">

        <section className="hero">

          <div className="hero-badge">
            ✦ AI-powered code understanding
          </div>

          <h1>
            Understand your code.
            <br />

            <span>
              Don't just run it.
            </span>
          </h1>

          <p>
            Paste your code and let AI explain the
            logic, identify problems, and help you
            improve it.
          </p>

        </section>


        {/* =========================
            WORKSPACE
        ========================= */}

        <section className="workspace">

          {/* CODE */}

          <div className="panel">

            <div className="panel-header">

              <div>
                <span className="panel-title">
                  Your Code
                </span>

                <span className="panel-description">
                  Paste or type your code
                </span>
              </div>


              <select
                value={language}
                onChange={(e) =>
                  setLanguage(e.target.value)
                }
              >

                <option value="python">
                  Python
                </option>

                <option value="javascript">
                  JavaScript
                </option>

                <option value="typescript">
                  TypeScript
                </option>

                <option value="cpp">
                  C++
                </option>

                <option value="java">
                  Java
                </option>

              </select>

            </div>


            <div className="editor">

              <CodeEditor
                language={language}
                value={code}
                onChange={setCode}
              />

            </div>


            <div className="editor-footer">

              <span>
                {code.split("\n").length} lines
              </span>

              <span>
                {language}
              </span>

            </div>

          </div>


          {/* =========================
              AI ANALYSIS
          ========================= */}

          <div className="panel analysis-panel">

            <div className="analysis-header">

              <div className="ai-icon">
                ✦
              </div>

              <div>

                <div className="panel-title">
                  AI Analysis
                </div>

                <div className="panel-description">
                  {loading
                    ? "Gemini is analyzing your code"
                    : explanation
                    ? "Analysis complete"
                    : "Your explanation will appear here"}
                </div>

              </div>

            </div>


            <div className="empty-analysis">

              {loading ? (
                <>
                  <div className="empty-icon">
                    ⟳
                  </div>

                  <h2>
                    Gemini is analyzing your code...
                  </h2>

                  <p>
                    Understanding your logic and
                    generating insights.
                  </p>
                </>
              ) : (
                renderExplanation()
              )}

            </div>

          </div>

        </section>


        {/* =========================
            ACTION
        ========================= */}

        <div className="action-area">

          <button
            className="explain-button"
            onClick={explainCode}
            disabled={loading}
          >

            <span>
              {loading ? "⟳" : "✦"}
            </span>

            {loading
              ? "Analyzing..."
              : "Explain Code"}

          </button>


          <div className="shortcut">

            <kbd>Ctrl</kbd>

            <span>+</span>

            <kbd>Enter</kbd>

            <span>
              to explain
            </span>

          </div>

        </div>

      </main>


      {/* =====================================================
          HISTORY MODAL
      ===================================================== */}

      {showHistory && (

        <div
          className="history-overlay"
          onClick={() =>
            setShowHistory(false)
          }
        >

          <div
            className="history-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            {/* HEADER */}

            <div className="history-modal-header">

              <div className="history-title-area">

                <div className="history-main-icon">
                  ◷
                </div>

                <div>

                  <h2>
                    Analysis History
                  </h2>

                  <p>
                    Your previous CodeMind analyses
                  </p>

                </div>

              </div>


              <button
                className="history-close"
                onClick={() =>
                  setShowHistory(false)
                }
              >
                ×
              </button>

            </div>


            {/* CONTENT */}

            <div className="history-content">

              {history.length === 0 ? (

                <div className="history-empty">

                  <div className="history-empty-icon">
                    ◷
                  </div>

                  <h3>
                    No analyses yet
                  </h3>

                  <p>
                    Your previous code explanations
                    will appear here.
                  </p>

                </div>

              ) : (

                <div className="history-list">

                  {history.map((item) => (

                    <div
                      className="history-card"
                      key={item.id}
                      onClick={() =>
                        loadHistory(item)
                      }
                      style={{
                        cursor: "pointer",
                      }}
                    >

                      <div className="history-card-icon">
                        {item.language ===
                        "python"
                          ? "🐍"
                          : "</>"}
                      </div>


                      <div className="history-card-main">

                        <div className="history-card-top">

                          <div>

                            <div className="history-card-title">
                              Code Analysis
                            </div>

                            <div className="history-card-language">
                              {item.language}
                            </div>

                          </div>


                          <div className="history-card-date">
                            {item.date}
                          </div>

                        </div>


                        <div className="history-code-preview">
                          {item.code.length > 450
                            ? item.code.slice(
                                0,
                                450
                              ) + "..."
                            : item.code}
                        </div>


                        <div className="history-card-footer">

                          <span>
                            ✦ AI Analysis
                          </span>

                          <span>
                            Click to reopen
                          </span>

                        </div>

                      </div>


                      <button
                        className="history-delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteHistory(item.id);
                        }}
                        title="Delete"
                      >
                        ×
                      </button>

                    </div>

                  ))}

                </div>

              )}

            </div>


            {/* FOOTER */}

            <div className="history-modal-footer">

              <span>
                {history.length}{" "}
                {history.length === 1
                  ? "analysis"
                  : "analyses"}{" "}
                saved locally
              </span>


              {history.length > 0 && (

                <button
                  className="clear-history"
                  onClick={clearHistory}
                >
                  Clear All History
                </button>

              )}

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;

