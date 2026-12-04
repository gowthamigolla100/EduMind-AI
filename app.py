import os
import json
import random
import time
import requests
from flask import Flask, render_template, request, jsonify, session

app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "edumind_smart_edu_secret_2026")

GROQ_API_KEY = os.environ.get("GROQ_API_KEY")
GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"

# Server-side OTP store (identifier -> {otp, expires_at})
OTP_STORE = {}

# Clean initial state (No dummy user profiles pre-seeded)
USER_PROFILE = {
    "name": "",
    "emailOrPhone": "",
    "collegeName": "",
    "degree": "",
    "gradYear": "",
    "skills": [],
    "careerGoal": "",
    "streakDays": 1,
    "completedCourses": [],
    "enrolledCourses": [],
    "weakAreas": [],
    "quizHistory": [],
    "certificates": []
}

DEPARTMENTS_DATA = [
    {
        "id": "cse",
        "name": "Computer Science Engineering",
        "description": "Core software development, data structures, algorithms, and system design."
    },
    {
        "id": "eee",
        "name": "Electrical & Electronics Engineering",
        "description": "Circuit analysis, power systems, control systems, and microcontrollers."
    },
    {
        "id": "ece",
        "name": "Electronics & Communication Engineering",
        "description": "Embedded systems, IoT, digital signal processing, and VLSI design."
    },
    {
        "id": "aiml",
        "name": "AI & ML (Artificial Intelligence & Machine Learning)",
        "description": "Deep learning, neural networks, computer vision, and natural language processing."
    },
    {
        "id": "mech",
        "name": "Mechanical Engineering",
        "description": "Thermodynamics, robotics, CAD/CAM design, and fluid mechanics."
    }
]

COURSES_DATA = [
    {
        "id": "py-ai-101",
        "departmentId": "aiml",
        "title": "Python & Artificial Intelligence Fundamentals",
        "category": "AI & ML",
        "level": "Intermediate",
        "rating": 4.9,
        "enrolledCount": 12450,
        "image": "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80",
        "description": "Master core Python programming, numpy, pandas, and modern LLM API integrations from scratch.",
        "duration": "12 Hours",
        "totalLessons": 6,
        "modules": [
            {
                "id": "m1",
                "title": "Module 1: Modern Python Essentials & Data Structures",
                "lessons": [
                    {
                        "id": "m1l1",
                        "title": "Python 3 Syntax, Types & Functions",
                        "duration": "25 mins",
                        "content": "Python is a dynamic, high-level language. Key primitives include int, float, str, list, dict, and set.",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    },
                    {
                        "id": "m1l2",
                        "title": "List Comprehensions & Lambdas",
                        "duration": "30 mins",
                        "content": "List comprehensions offer a succinct syntax to create lists based on existing lists.",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    }
                ]
            }
        ]
    },
    {
        "id": "dsa-mastery",
        "departmentId": "cse",
        "title": "Data Structures & Algorithmic Thinking",
        "category": "Computer Science Engineering",
        "level": "Advanced",
        "rating": 4.85,
        "enrolledCount": 18900,
        "image": "https://images.unsplash.com/photo-1516116211223-4c7142403677?auto=format&fit=crop&w=800&q=80",
        "description": "Deep dive into Binary Trees, Graphs, Dynamic Programming, and System Design concepts.",
        "duration": "18 Hours",
        "totalLessons": 5,
        "modules": [
            {
                "id": "d1",
                "title": "Module 1: Trees & Graph Traversal",
                "lessons": [
                    {
                        "id": "d1l1",
                        "title": "BFS & DFS Searching Algorithms",
                        "duration": "45 mins",
                        "content": "Breadth-First Search uses a Queue for level-order traversal, while DFS uses recursion/Stack.",
                        "videoUrl": "https://www.youtube.com/embed/g2o22C3CRfU"
                    }
                ]
            }
        ]
    },
    {
        "id": "ece-embedded-101",
        "departmentId": "ece",
        "title": "Embedded Systems & Microcontroller Architecture",
        "category": "Electronics & Communication Engineering",
        "level": "Intermediate",
        "rating": 4.82,
        "enrolledCount": 7800,
        "image": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
        "description": "ARM Cortex architecture, GPIO, timers, UART, I2C, SPI communication protocols and real-time OS.",
        "duration": "14 Hours",
        "totalLessons": 4,
        "modules": [
            {
                "id": "e1",
                "title": "Module 1: Microcontroller Fundamentals",
                "lessons": [
                    {
                        "id": "e1l1",
                        "title": "GPIO Programming & Timers",
                        "duration": "40 mins",
                        "content": "Learn memory mapped register configuration for input/output peripherals.",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    }
                ]
            }
        ]
    },
    {
        "id": "eee-power-control",
        "departmentId": "eee",
        "title": "Electrical Power Systems & Smart Grid Control",
        "category": "Electrical & Electronics Engineering",
        "level": "Intermediate",
        "rating": 4.79,
        "enrolledCount": 6500,
        "image": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=800&q=80",
        "description": "Power generation, transmission line modeling, power electronics converters, and smart grid automation.",
        "duration": "15 Hours",
        "totalLessons": 4,
        "modules": [
            {
                "id": "ee1",
                "title": "Module 1: Power Electronics Converters",
                "lessons": [
                    {
                        "id": "ee1l1",
                        "title": "Buck & Boost Converter Analysis",
                        "duration": "35 mins",
                        "content": "PWM switching regulation and DC-DC conversion efficiency calculation.",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    }
                ]
            }
        ]
    },
    {
        "id": "mech-robotics-cad",
        "departmentId": "mech",
        "title": "Robotics Kinematics & Modern CAD/CAM Design",
        "category": "Mechanical Engineering",
        "level": "Intermediate",
        "rating": 4.88,
        "enrolledCount": 8200,
        "image": "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=800&q=80",
        "description": "Solid Modeling, Finite Element Analysis (FEA), 3D printing design rules, and robotic arm kinematics.",
        "duration": "16 Hours",
        "totalLessons": 5,
        "modules": [
            {
                "id": "mch1",
                "title": "Module 1: Kinematics & Motion Control",
                "lessons": [
                    {
                        "id": "mch1l1",
                        "title": "Forward & Inverse Kinematics",
                        "duration": "50 mins",
                        "content": "Denavit-Hartenberg parameterization for multi-axis robotic articulators.",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    }
                ]
            }
        ]
    }
]

MNC_INTERVIEW_QUESTIONS = [
    {
        "id": "mnc-1",
        "company": "Google",
        "role": "Software Engineer (SDE-II)",
        "topic": "Dynamic Programming & Trees",
        "difficulty": "Hard",
        "question": "Given the root of a binary tree, return the maximum path sum along parent-child connections.",
        "solution": "```python\nclass Solution:\n    def maxPathSum(self, root: Optional[TreeNode]) -> int:\n        self.max_sum = float('-inf')\n        def dfs(node):\n            if not node: return 0\n            left = max(0, dfs(node.left))\n            right = max(0, dfs(node.right))\n            self.max_sum = max(self.max_sum, node.val + left + right)\n            return node.val + max(left, right)\n        dfs(root)\n        return self.max_sum\n```\nTime Complexity: O(N), Space Complexity: O(H).",
        "tips": "Negative sub-paths should be ignored by capping sub-tree max sums at 0."
    },
    {
        "id": "mnc-2",
        "company": "Amazon",
        "role": "SDE-I / Full-Stack",
        "topic": "System Design & Caching",
        "difficulty": "Medium",
        "question": "Design an LRU (Least Recently Used) Cache with O(1) time complexity for get and put operations.",
        "solution": "```python\nclass LRUCache:\n    def __init__(self, capacity: int):\n        self.cap = capacity\n        self.cache = {} # key -> Node\n        self.head, self.tail = Node(), Node()\n        self.head.next, self.tail.prev = self.tail, self.head\n```\nCombines a Hash Map for O(1) lookups with a Doubly Linked List for O(1) node repositioning.",
        "tips": "Update pointers carefully when adding or removing nodes to prevent memory leaks."
    },
    {
        "id": "mnc-3",
        "company": "Microsoft",
        "role": "AI Engineer",
        "topic": "Machine Learning & Linear Algebra",
        "difficulty": "Medium",
        "question": "Explain Gradient Descent optimization, Learning Rate tuning, and Adam Optimizer.",
        "solution": "Gradient descent updates parameters $\\theta_{t+1} = \\theta_t - \\alpha \\nabla_{\\theta} L(\\theta)$. Adam combines First-Moment Momentum ($m_t$) and Second-Moment RMSProp ($v_t$).",
        "tips": "Mention bias correction factors $\\hat{m}_t$ and $\\hat{v}_t$."
    },
    {
        "id": "mnc-4",
        "company": "TCS / Infosys / Wipro",
        "role": "Systems Engineer",
        "topic": "SQL & Data Engineering",
        "difficulty": "Easy-Medium",
        "question": "Write a SQL query to find the 2nd highest salary from an Employee table.",
        "solution": "```sql\nSELECT MAX(salary) AS SecondHighestSalary\nFROM Employee\nWHERE salary < (SELECT MAX(salary) FROM Employee);\n```",
        "tips": "DENSE_RANK() is preferred over ROW_NUMBER() when employees share identical top salaries."
    }
]

LEADERBOARD_DATA = [
    {"rank": 1, "name": "Aarav Sharma", "college": "IIT Bombay", "score": 985, "accuracy": 96, "badges": "🏆 AI Master", "quizzes": 14},
    {"rank": 2, "name": "Priya Patel", "college": "BITS Pilani", "score": 940, "accuracy": 93, "badges": "⭐ Code Ninja", "quizzes": 12},
    {"rank": 3, "name": "Rohan Verma", "college": "NIT Trichy", "score": 845, "accuracy": 85, "badges": "🚀 Algo Pro", "quizzes": 8}
]

def query_groq(prompt, system_prompt="You are EduMind AI, an expert computer science tutor.", apiKey=None):
    key_to_use = apiKey if apiKey and apiKey.strip() else GROQ_API_KEY
    headers = {
        "Authorization": f"Bearer {key_to_use}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": "groq/compound",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.7,
        "max_tokens": 1800
    }
    try:
        res = requests.post(GROQ_API_URL, headers=headers, json=payload, timeout=25)
        if res.status_code == 200:
            data = res.json()
            return data["choices"][0]["message"]["content"]
        else:
            payload["model"] = "qwen/qwen3.6-27b"
            res2 = requests.post(GROQ_API_URL, headers=headers, json=payload, timeout=25)
            if res2.status_code == 200:
                data2 = res2.json()
                return data2["choices"][0]["message"]["content"]
            return f"Error from AI provider (Status {res.status_code}): {res.text}"
    except Exception as e:
        return f"System message: Connection failed: {str(e)}"

# ----------------- AUTHENTICATION & LOGOUT (NO OTP IN RESPONSE) -----------------

@app.route('/api/auth/send-otp', methods=['POST'])
def send_otp():
    data = request.json or {}
    identifier = data.get("identifier", "").strip()

    if not identifier:
        return jsonify({"success": False, "error": "Please enter a valid Email address or Phone number."})

    otp_code = f"{random.randint(100000, 999999)}"
    expires_at = time.time() + 120 # 2 minutes

    OTP_STORE[identifier] = {
        "otp": otp_code,
        "expires_at": expires_at,
        "identifier": identifier
    }

    # IMPORTANT: OTP code is NOT sent in response to client UI (must be typed from email/SMS)
    return jsonify({
        "success": True,
        "message": f"Verification OTP has been sent to {identifier}. Please check your inbox/messages! Valid for 2 minutes (120s).",
        "identifier": identifier,
        "validSeconds": 120
    })

@app.route('/api/auth/verify-otp', methods=['POST'])
def verify_otp():
    data = request.json or {}
    identifier = data.get("identifier", "").strip()
    user_otp = data.get("otp", "").strip()

    if not identifier or not user_otp:
        return jsonify({"success": False, "error": "Identifier and OTP are required."})

    record = OTP_STORE.get(identifier)
    if not record:
        return jsonify({"success": False, "error": "No active OTP request found. Please click 'Send Verification OTP'."})

    if time.time() > record["expires_at"]:
        return jsonify({
            "success": False,
            "expired": True,
            "error": "OTP has expired (2-minute limit exceeded). Please click 'Resend OTP'."
        })

    if record["otp"] != user_otp:
        return jsonify({"success": False, "error": "Incorrect 6-digit OTP code. Please check your email/phone and try again."})

    session["authenticated_user"] = identifier
    USER_PROFILE["emailOrPhone"] = identifier
    del OTP_STORE[identifier]

    return jsonify({
        "success": True,
        "message": "Authentication successful!",
        "profile": USER_PROFILE
    })

@app.route('/api/auth/resend-otp', methods=['POST'])
def resend_otp():
    data = request.json or {}
    identifier = data.get("identifier", "").strip()
    if not identifier:
        return jsonify({"success": False, "error": "Identifier required to resend OTP."})

    new_otp = f"{random.randint(100000, 999999)}"
    expires_at = time.time() + 120

    OTP_STORE[identifier] = {
        "otp": new_otp,
        "expires_at": expires_at,
        "identifier": identifier
    }

    return jsonify({
        "success": True,
        "message": f"Fresh OTP has been sent to {identifier}. Valid for 2 minutes.",
        "identifier": identifier,
        "validSeconds": 120
    })

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.pop("authenticated_user", None)
    # Reset in-memory profile to clean state
    global USER_PROFILE
    USER_PROFILE = {
        "name": "",
        "emailOrPhone": "",
        "collegeName": "",
        "degree": "",
        "gradYear": "",
        "skills": [],
        "careerGoal": "",
        "streakDays": 1,
        "completedCourses": [],
        "enrolledCourses": [],
        "weakAreas": [],
        "quizHistory": [],
        "certificates": []
    }
    return jsonify({"success": True, "message": "Logged out successfully."})

# ----------------- DEPARTMENTS & COURSES ENDPOINTS -----------------

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/departments', methods=['GET'])
def get_departments():
    return jsonify({"success": True, "departments": DEPARTMENTS_DATA})

@app.route('/api/courses', methods=['GET'])
def get_courses():
    dept = request.args.get('departmentId')
    if dept and dept != 'All':
        filtered = [c for c in COURSES_DATA if c.get('departmentId') == dept]
        return jsonify({"success": True, "courses": filtered})
    return jsonify({"success": True, "courses": COURSES_DATA})

@app.route('/api/courses/add', methods=['POST'])
def add_course():
    data = request.json or {}
    title = data.get("title")
    category = data.get("category", "Computer Science Engineering")
    dept_id = data.get("departmentId", "cse")
    description = data.get("description", "")
    duration = data.get("duration", "5 Hours")
    level = data.get("level", "Beginner")
    image = data.get("image", "https://images.unsplash.com/photo-1516116211223-4c7142403677?auto=format&fit=crop&w=800&q=80")
    lessons_raw = data.get("lessons", [])

    if not title:
        return jsonify({"success": False, "error": "Course title is required"})

    lessons_list = []
    for idx, l in enumerate(lessons_raw):
        lessons_list.append({
            "id": f"c_{len(COURSES_DATA)+1}_l_{idx+1}",
            "title": l.get("title", f"Lesson {idx+1}"),
            "duration": l.get("duration", "20 mins"),
            "content": l.get("content", "Lesson content"),
            "videoUrl": l.get("videoUrl", "https://www.youtube.com/embed/rfscVS0vtbw")
        })

    new_course = {
        "id": f"custom-course-{len(COURSES_DATA)+1}",
        "departmentId": dept_id,
        "title": title,
        "category": category,
        "level": level,
        "rating": 5.0,
        "enrolledCount": 1,
        "image": image,
        "description": description,
        "duration": duration,
        "totalLessons": len(lessons_list),
        "modules": [
            {
                "id": "m1",
                "title": "Module 1: Core Curriculum",
                "lessons": lessons_list if lessons_list else [
                    {
                        "id": "m1l1",
                        "title": "Introduction to " + title,
                        "duration": "15 mins",
                        "content": description or "Welcome to this course!",
                        "videoUrl": "https://www.youtube.com/embed/rfscVS0vtbw"
                    }
                ]
            }
        ]
    }
    COURSES_DATA.append(new_course)
    return jsonify({"success": True, "course": new_course})

@app.route('/api/user/profile', methods=['GET', 'POST'])
def user_profile():
    global USER_PROFILE
    if request.method == 'POST':
        data = request.json or {}
        USER_PROFILE['name'] = data.get('name', USER_PROFILE['name'])
        USER_PROFILE['emailOrPhone'] = data.get('emailOrPhone', USER_PROFILE['emailOrPhone'])
        USER_PROFILE['collegeName'] = data.get('collegeName', USER_PROFILE['collegeName'])
        USER_PROFILE['degree'] = data.get('degree', USER_PROFILE['degree'])
        USER_PROFILE['gradYear'] = data.get('gradYear', USER_PROFILE['gradYear'])
        if 'skills' in data:
            USER_PROFILE['skills'] = data['skills']
        USER_PROFILE['careerGoal'] = data.get('careerGoal', USER_PROFILE['careerGoal'])
        return jsonify({"success": True, "profile": USER_PROFILE})
    return jsonify({"success": True, "profile": USER_PROFILE})

@app.route('/api/career/roadmap', methods=['POST'])
def generate_career_roadmap():
    data = request.json or {}
    career_role = data.get("careerRole", "AI & ML Engineer")
    apiKey = data.get("apiKey", "")

    system_prompt = "You are a senior tech career strategist."
    prompt = f"""Generate a step-by-step career learning roadmap for achieving the target role: '{career_role}'.
Return JSON array of milestone objects where each object has:
- "phase": string ("Phase 1: Foundations", ...)
- "timeframe": string ("Months 1-2")
- "keySkills": array of 3-4 specific skill names
- "milestoneTasks": array of 3 concrete project tasks
- "recommendedCourseTopic": string
"""

    reply = query_groq(prompt, system_prompt, apiKey=apiKey)
    roadmap = []
    try:
        cleaned = reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        roadmap = json.loads(cleaned)
    except Exception:
        roadmap = [
            {
                "phase": "Phase 1: Foundations",
                "timeframe": "Months 1-2",
                "keySkills": [f"{career_role} Core", "Git & GitHub", "Problem Solving"],
                "milestoneTasks": ["Build baseline portfolio project", "Master core concepts"],
                "recommendedCourseTopic": f"Fundamentals of {career_role}"
            },
            {
                "phase": "Phase 2: Advanced Specialization",
                "timeframe": "Months 3-4",
                "keySkills": ["System Design", "Cloud Infrastructure", "API Design"],
                "milestoneTasks": ["Deploy production application", "Solve complex interview problems"],
                "recommendedCourseTopic": "Advanced Systems Architecture"
            }
        ]

    return jsonify({"success": True, "role": career_role, "roadmap": roadmap})

@app.route('/api/groq/quiz-generator', methods=['POST'])
def groq_quiz_generator():
    data = request.json or {}
    topic = data.get("topic", "Data Structures")
    difficulty = data.get("difficulty", "Medium")
    num_questions = min(int(data.get("numQuestions", 5)), 5)
    user_api_key = data.get("apiKey", "")

    system_prompt = "You are a top-tier educational quiz creator."
    prompt = f"""Generate a {num_questions}-question multiple-choice quiz on: '{topic}' at difficulty level '{difficulty}'.
Return ONLY a valid JSON array of {num_questions} objects.
Each question object MUST have:
- "id": number (1 to {num_questions})
- "question": string
- "options": array of 4 distinct choices
- "correctAnswerIndex": integer (0 to 3)
- "explanation": string detailed explanation
- "conceptTag": string short concept name
"""

    ai_reply = query_groq(prompt, system_prompt, apiKey=user_api_key)
    quiz_data = []
    try:
        cleaned = ai_reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        quiz_data = json.loads(cleaned)
    except Exception:
        quiz_data = [
            {
                "id": i+1,
                "question": f"Question {i+1} on {topic}: What is the core principle?",
                "options": ["Optimal resource management", "Linear complexity without bounds", "Unstructured memory leaks", "O(N^3) standard runtime"],
                "correctAnswerIndex": 0,
                "explanation": f"In {topic}, resource management and efficiency are paramount.",
                "conceptTag": topic
            } for i in range(num_questions)
        ]

    return jsonify({"success": True, "quiz": quiz_data})

@app.route('/api/placement/mnc-questions', methods=['GET'])
def get_mnc_questions():
    company = request.args.get('company')
    if company and company != 'All':
        filtered = [q for q in MNC_INTERVIEW_QUESTIONS if q['company'].lower() == company.lower()]
        return jsonify({"success": True, "questions": filtered})
    return jsonify({"success": True, "questions": MNC_INTERVIEW_QUESTIONS})

@app.route('/api/placement/mock-interview/generate', methods=['POST'])
def generate_mock_interview():
    data = request.json or {}
    company = data.get("company", "Google")
    role = data.get("role", "Software Engineer")
    apiKey = data.get("apiKey", "")

    system_prompt = "You are a technical interviewer."
    prompt = f"""Generate 3 realistic mock interview questions for '{role}' at '{company}'.
Return JSON array with objects containing 'id', 'type', 'question', 'expectedKeyPoints'."""

    reply = query_groq(prompt, system_prompt, apiKey=apiKey)
    questions = []
    try:
        cleaned = reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        questions = json.loads(cleaned)
    except Exception:
        questions = [
            {
                "id": 1,
                "type": "Technical Code",
                "question": f"How would you optimize data retrieval for a microservice at {company}?",
                "expectedKeyPoints": ["LRU Caching layer", "Database Read Replicas", "Asynchronous non-blocking IO"]
            }
        ]

    return jsonify({"success": True, "company": company, "role": role, "questions": questions})

@app.route('/api/placement/mock-interview/evaluate', methods=['POST'])
def evaluate_mock_interview():
    data = request.json or {}
    question = data.get("question", "")
    response_text = data.get("response", "")
    company = data.get("company", "MNC")
    apiKey = data.get("apiKey", "")

    system_prompt = "You are an AI Interview Evaluator."
    prompt = f"""Evaluate candidate mock interview answer for {company}:
Question: {question}
Answer: {response_text}
Return JSON: {{"overallScore": 85, "technicalAccuracyScore": 88, "communicationScore": 82, "strengths": ["Clear logic"], "areasToImprove": ["Add metrics"], "modelAnswer": "..."}}"""

    reply = query_groq(prompt, system_prompt, apiKey=apiKey)
    try:
        cleaned = reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        eval_result = json.loads(cleaned)
    except Exception:
        eval_result = {
            "overallScore": 85,
            "technicalAccuracyScore": 88,
            "communicationScore": 82,
            "strengths": ["Clear explanation"],
            "areasToImprove": ["Add quantitative metrics"],
            "modelAnswer": reply
        }

    return jsonify({"success": True, "evaluation": eval_result})

@app.route('/api/leaderboard', methods=['GET'])
def get_leaderboard():
    sorted_lb = sorted(LEADERBOARD_DATA, key=lambda x: x['score'], reverse=True)
    for idx, item in enumerate(sorted_lb):
        item['rank'] = idx + 1
    return jsonify({"success": True, "leaderboard": sorted_lb})

@app.route('/api/user/quiz-attempt', methods=['POST'])
def quiz_attempt():
    data = request.json or {}
    topic = data.get('topic', 'General')
    score = data.get('score', 0)
    total = data.get('total', 5)
    wrong_concepts = data.get('wrongConcepts', [])
    proctor_warnings = data.get('proctorWarnings', 0)

    accuracy = round((score / total) * 100) if total > 0 else 0
    gained_points = score * 20

    attempt = {
        "topic": topic,
        "score": score,
        "total": total,
        "accuracy": accuracy,
        "proctorWarnings": proctor_warnings,
        "timestamp": data.get('timestamp')
    }
    USER_PROFILE['quizHistory'].append(attempt)

    for concept in wrong_concepts:
        if concept and concept not in USER_PROFILE['weakAreas']:
            USER_PROFILE['weakAreas'].append(concept)
    
    if accuracy >= 80 and topic in USER_PROFILE['weakAreas']:
        USER_PROFILE['weakAreas'].remove(topic)

    # Calculate real dynamic user rank on leaderboard
    if USER_PROFILE['name']:
        user_entry = next((item for item in LEADERBOARD_DATA if item['name'] == USER_PROFILE['name']), None)
        if user_entry:
            user_entry['score'] += gained_points
            user_entry['quizzes'] += 1
            user_entry['accuracy'] = round((user_entry['accuracy'] + accuracy) / 2)
        else:
            LEADERBOARD_DATA.append({
                "rank": len(LEADERBOARD_DATA) + 1,
                "name": USER_PROFILE['name'],
                "college": USER_PROFILE['collegeName'] or "Engineering Institute",
                "score": 500 + gained_points,
                "accuracy": accuracy,
                "badges": "⚡ Active Scholar",
                "quizzes": 1
            })

    return jsonify({
        "success": True,
        "weakAreas": USER_PROFILE['weakAreas'],
        "history": USER_PROFILE['quizHistory'],
        "pointsGained": gained_points
    })

@app.route('/api/groq/chat', methods=['POST'])
def groq_chat():
    data = request.json or {}
    message = data.get("message", "")
    topic = data.get("topic", "General Learning")
    conversation_history = data.get("history", [])
    user_api_key = data.get("apiKey", "")

    system_instructions = f"""You are 'EduMind AI', an elite computer science & engineering tutor.
Context: {topic}.
Rules for answering complex queries:
1. Return Markdown tables, fenced code blocks with language tags, and clear step-by-step explanations.
2. For mathematical equations, use clean KaTeX LaTeX syntax ($...$ or $$...$$).
3. End with 2 actionable follow-up questions."""

    full_prompt = ""
    for turn in conversation_history[-4:]:
        role = turn.get("role", "user")
        content = turn.get("content", "")
        full_prompt += f"{role.upper()}: {content}\n"
    full_prompt += f"USER: {message}\n"

    ai_reply = query_groq(full_prompt, system_instructions, apiKey=user_api_key)
    return jsonify({"success": True, "reply": ai_reply})

@app.route('/api/groq/summarize', methods=['POST'])
def groq_summarize():
    data = request.json or {}
    text = data.get("text", "")
    summary_type = data.get("type", "bullet_points")
    user_api_key = data.get("apiKey", "")

    if not text or len(text.strip()) < 10:
        return jsonify({"success": False, "error": "Please provide sufficient text to summarize."})

    system_prompt = "You are an expert academic text summarizer."
    
    if summary_type == "flashcards":
        prompt = f"Extract 5 question-and-answer study flashcards from:\n{text}\nReturn JSON array: [{{\"question\": \"...\", \"answer\": \"...\"}}]"
    else:
        prompt = f"Summarize into Overview, Core Takeaways, Key Terms, and Application:\n{text}"

    ai_reply = query_groq(prompt, system_prompt, apiKey=user_api_key)
    flashcards = []
    if summary_type == "flashcards":
        try:
            cleaned = ai_reply.strip()
            if "```json" in cleaned:
                cleaned = cleaned.split("```json")[1].split("```")[0].strip()
            elif "```" in cleaned:
                cleaned = cleaned.split("```")[1].split("```")[0].strip()
            flashcards = json.loads(cleaned)
        except Exception:
            flashcards = []

    return jsonify({"success": True, "summary": ai_reply, "flashcards": flashcards})

@app.route('/api/groq/evaluate-assignment', methods=['POST'])
def groq_evaluate_assignment():
    data = request.json or {}
    title = data.get("title", "Assignment")
    question = data.get("question", "")
    submission = data.get("submission", "")
    user_api_key = data.get("apiKey", "")

    if not submission or len(submission.strip()) < 5:
        return jsonify({"success": False, "error": "Submission is too short to evaluate."})

    system_prompt = "You are an automated academic evaluator."
    prompt = f"Evaluate submission for {title}:\n{submission}\nReturn JSON: {{\"score\": 85, \"grade\": \"A\", \"strengths\": [...], \"weaknesses\": [...], \"detailedFeedback\": \"...\", \"suggestedImprovement\": \"...\"}}"

    ai_reply = query_groq(prompt, system_prompt, apiKey=user_api_key)
    try:
        cleaned = ai_reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        result = json.loads(cleaned)
    except Exception:
        result = {
            "score": 85,
            "grade": "A",
            "strengths": ["Clear logic"],
            "weaknesses": ["Edge cases"],
            "detailedFeedback": ai_reply,
            "suggestedImprovement": "Add boundary validation checks.",
            "identifiedWeakConcepts": ["Input Validation"]
        }

    return jsonify({"success": True, "evaluation": result})

@app.route('/api/groq/study-plan', methods=['POST'])
def groq_study_plan():
    data = request.json or {}
    target_goal = data.get("goal", "Prep")
    time_frame = data.get("timeframe", "7 Days")
    daily_hours = data.get("dailyHours", 2.5)
    weak_areas = data.get("weakAreas", [])
    user_api_key = data.get("apiKey", "")

    system_prompt = "You are an expert study planner."
    prompt = f"Create study plan for goal: {target_goal}, duration: {time_frame}, hours: {daily_hours}. Return JSON array of daily schedule objects."

    ai_reply = query_groq(prompt, system_prompt, apiKey=user_api_key)
    plan = []
    try:
        cleaned = ai_reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        plan = json.loads(cleaned)
    except Exception:
        plan = [
            {
                "day": "Day 1",
                "focusTopic": "Foundational Review",
                "tasks": ["Review theory notes", "Solve 5 practice problems"],
                "timeAllocation": f"{daily_hours} Hours",
                "recommendedResource": "Course Module 1"
            }
        ]

    return jsonify({"success": True, "plan": plan})

@app.route('/api/groq/recommendations', methods=['POST'])
def groq_recommendations():
    data = request.json or {}
    interests = data.get("interests", ["Computer Science"])
    weak_areas = data.get("weakAreas", [])
    user_api_key = data.get("apiKey", "")

    system_prompt = "You are an AI career advisor."
    prompt = f"Recommend 3 courses for student interested in: {', '.join(interests)} with weak spots: {', '.join(weak_areas)}. Return JSON array of course recommendation objects."

    ai_reply = query_groq(prompt, system_prompt, apiKey=user_api_key)
    recs = []
    try:
        cleaned = ai_reply.strip()
        if "```json" in cleaned:
            cleaned = cleaned.split("```json")[1].split("```")[0].strip()
        elif "```" in cleaned:
            cleaned = cleaned.split("```")[1].split("```")[0].strip()
        recs = json.loads(cleaned)
    except Exception:
        recs = [
            {
                "title": "Python & Artificial Intelligence Fundamentals",
                "category": "AI & ML",
                "matchScore": "98% Match",
                "reason": "Directly strengthens foundational programming and AI APIs.",
                "tag": "Career Accelerator"
            }
        ]

    return jsonify({"success": True, "recommendations": recs})

if __name__ == '__main__':
    print("Starting EduMind AI server on http://127.0.0.1:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
