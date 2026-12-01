# FeedDev

FeedDev is a web application developed for the SOEN 287 course at Concordia University. It helps developers collect, organize, and manage customer feedback.

Developers can register, log in to a private dashboard, and share a unique feedback link with customers. Customers can submit bug reports, feature requests, and usability feedback without creating an account.

The dashboard allows developers to view, filter, update, and delete their tickets. It also includes an optional Gemini AI feature that analyzes feedback and suggests a summary, priority, missing information, and next steps.

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js, Express.js
- **Authentication:** Express sessions and bcrypt
- **Storage:** Local JSON files
- **AI Integration:** Google Gemini API

## How to Run

**Requirements:** Node.js 22 or newer and npm.

1. Clone the repository and open the project folder:

```bash
git clone https://github.com/nadirtaleb2/SOEN-287-project.git
cd SOEN-287-project
```

2. Install the dependencies:

```bash
npm install
```

3. Generate the local environment configuration:

```bash
npm run setup
```

4. To use AI analysis, open the generated `.env` file and configure your Gemini API key:

```env
GEMINI_API_KEY=your_api_key_here
```

The application can run without a Gemini API key, but AI analysis will be unavailable.

5. Start the application:

```bash
npm start
```

6. Open the application in your browser:

http://localhost:3000

**Windows PowerShell:** If the `npm` command is blocked by script execution restrictions, use `npm.cmd` instead.

## Using FeedDev

Register a developer account and log in to access your dashboard. From there, copy your public feedback link and share it with customers.

Customers can submit feedback through that link without logging in. Developers can refresh their inbox to view new tickets, update their statuses, delete tickets, or request AI analysis.

**Note:** FeedDev is designed to run locally for this course project. Data is stored in local JSON files, and feedback links using `localhost` are accessible on the computer running the application.
