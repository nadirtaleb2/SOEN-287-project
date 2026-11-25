const fs = require("fs");
const path = require("path");
const { isValidAnalysis } = require("./ai");

const dataDirectory = path.join(__dirname, "data");
const ticketsFile = path.join(dataDirectory, "tickets.json");
const ticketCategories = ["Bug", "Feature request", "Usability", "Other"];
const ticketStatuses = ["New", "In Review", "Planned", "Completed"];

function isValidAI(ai) {
  if (!ai || typeof ai !== "object" || Array.isArray(ai)) {
    return false;
  }
  if (ai.state === "analyzed") {
    // The saved state wraps the same four fields validated at the Gemini boundary.
    const { state, ...analysis } = ai;
    return isValidAnalysis(analysis);
  }
  const isEmpty = ai.summary === null && ai.suggestedPriority === null &&
    Array.isArray(ai.missingInfo) && ai.missingInfo.length === 0 && ai.nextStep === null;
  if (ai.state === "not_analyzed") {
    return isEmpty;
  }
  return ai.state === "ai_failed" && isEmpty && typeof ai.error === "string" &&
    ai.error.trim().length > 0 && ai.error.length <= 500;
}

function readTickets() {
  if (!fs.existsSync(ticketsFile)) {
    return [];
  }

  // Preserve malformed existing files instead of silently replacing saved feedback.
  const tickets = JSON.parse(fs.readFileSync(ticketsFile, "utf8"));
  if (!Array.isArray(tickets) || tickets.some(function (ticket) {
    return !ticket || typeof ticket.id !== "string" || ticket.id.length === 0 ||
      typeof ticket.ownerId !== "string" || ticket.ownerId.length === 0 ||
      typeof ticket.message !== "string" || ticket.message.trim().length < 10 ||
      ticket.message.length > 2000 || !ticketCategories.includes(ticket.category) ||
      !ticketStatuses.includes(ticket.status) || typeof ticket.createdAt !== "string" ||
      Number.isNaN(Date.parse(ticket.createdAt)) || !isValidAI(ticket.ai);
  })) {
    throw new Error("The local ticket file has an invalid format.");
  }
  return tickets;
}

function saveTicket(ticket) {
  // Keep read/append/write together, without an async wait, for this single-process demo.
  const tickets = readTickets();
  tickets.push(ticket);
  writeTickets(tickets);
}

function updateTicketStatus(ticketId, ownerId, status) {
  if (!ticketStatuses.includes(status)) {
    throw new Error("The ticket status is invalid.");
  }
  // Change one allowed field in fresh data, preserving the original message and AI.
  const tickets = readTickets();
  const ticket = tickets.find(function (savedTicket) {
    return savedTicket.id === ticketId && savedTicket.ownerId === ownerId;
  });
  if (!ticket) {
    return null;
  }
  ticket.status = status;
  writeTickets(tickets);
  return ticket;
}

function deleteTicket(ticketId, ownerId) {
  // Match both ID and owner again at the storage boundary, not a browser owner ID.
  const tickets = readTickets();
  const index = tickets.findIndex(function (ticket) {
    return ticket.id === ticketId && ticket.ownerId === ownerId;
  });
  if (index === -1) {
    return null;
  }
  const deleted = tickets.splice(index, 1)[0];
  writeTickets(tickets);
  return deleted;
}

function updateTicketAI(ticketId, ownerId, ai) {
  if (!isValidAI(ai)) {
    throw new Error("The AI data has an invalid format.");
  }
  // Gemini awaited a network response. Read again so new feedback is never lost.
  const tickets = readTickets();
  const ticket = tickets.find(function (savedTicket) {
    return savedTicket.id === ticketId && savedTicket.ownerId === ownerId;
  });
  if (!ticket) {
    return null;
  }
  ticket.ai = ai;
  // Only this ticket's AI fields change; its original text and real status stay intact.
  writeTickets(tickets);
  return ticket;
}

function writeTickets(tickets) {
  fs.mkdirSync(dataDirectory, { recursive: true });
  const temporaryFile = ticketsFile + ".tmp";

  try {
    fs.writeFileSync(temporaryFile, JSON.stringify(tickets, null, 2) + "\n", { mode: 0o600 });
    fs.renameSync(temporaryFile, ticketsFile);
  } catch (error) {
    if (fs.existsSync(temporaryFile)) {
      fs.unlinkSync(temporaryFile);
    }
    throw error;
  }
}

module.exports = {
  readTickets, saveTicket, updateTicketStatus, deleteTicket, updateTicketAI,
  ticketCategories, ticketStatuses
};
