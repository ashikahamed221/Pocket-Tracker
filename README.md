# 💰 Pocket Tracker

A personal finance management application built with Next.js that helps users track their income, expenses, and savings goals in one place. Monitor your financial activities, analyze spending patterns, and manage your money more effectively through a clean and intuitive dashboard.

## 🚀 Live Demo

[View Pocket Tracker](https://pocket-tracker-taupe.vercel.app/)

## ✨ Features

- **Dashboard:** Get an overview of your financial activities with income, expenses, and savings summaries.
- **Income Management:** Add and manage income records.
- **Expense Management:** Record and track daily expenses.
- **Transaction History:** View and manage all income and expense transactions in one place.
- **Financial Reports:** Generate reports to understand your financial activities and spending patterns.
- **Savings Goals:** Create savings goals, track contributions, and monitor your progress.
- **Responsive Design:** Access and manage your finances across different screen sizes.

## 🛠️ Tech Stack

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS
- Shadcn UI

**Backend**
- Next.js API Routes / Route Handlers
- Prisma ORM

**Database**
- Supabase (PostgreSQL)

**Tools & Deployment**
- Git & GitHub
- Vercel

## 📸 Screenshots

<img width="1908" height="912" alt="pocket-tracker" src="https://github.com/user-attachments/assets/24702728-be0e-4ad5-afa1-d620d35dafd5" />


## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/ashikahamed221/Pocket-Tracker.git
```

### 2. Navigate to the Project Directory

```bash
cd Pocket-Tracker
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and add the environment variables required by your Prisma and Supabase configuration.

```env
DATABASE_URL="your_database_connection_string"
```

Replace the placeholder with your actual Supabase PostgreSQL connection string.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📂 Project Structure

```text
Pocket-Tracker/
├── prisma/
│   └── schema.prisma
├── public/
│   └── images/
├── src/
│   ├── app/
│   │   ├── api/
│   │   ├── dashboard/
│   │   └── ...
│   ├── components/
│   └── lib/
├── .env
├── .env.example
├── package.json
└── README.md
```

*Note: The structure above is illustrative. Adjust it to match your actual project folders.*

## 🔒 Security

- Keep database credentials and environment variables private.
- Never commit your `.env` file to GitHub.
- Use environment variables for sensitive configuration.

## 🎯 Future Improvements

- AI-powered Budget Planner
- Intelligent spending insights
- Enhanced financial analytics
- Additional savings goal recommendations

## 👨‍💻 Author

**Ashik Ahamed**

Full Stack Developer | MERN Stack Developer

- GitHub: [@ashikahamed221](https://github.com/ashikahamed221)
- Portfolio: [Visit My Portfolio](https://my-portfolio-three-liart-33.vercel.app/)

---

⭐ If you find this project useful, consider giving it a star!
