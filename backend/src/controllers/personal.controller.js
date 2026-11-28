import mongoose from 'mongoose';
import { CalendarEvent, Contact, Message, Note } from '../models/personal.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const ROLE_LABELS = { contractor: 'Contractor', supervisor: 'Supervisor', worker: 'Worker', material_shop: 'Material Shop' };

/** Today's date as 'YYYY-MM-DD' in India (where Sankalp operates). */
export function todayKey() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

async function findOwned(Model, id, userId, label) {
  const doc = await Model.findOne({ _id: id, user: userId });
  if (!doc) throw ApiError.notFound(`${label} not found`);
  return doc;
}

/* ---------------- Notes ---------------- */
export async function listNotes(req, res) {
  const notes = await Note.find({ user: req.user._id }).sort({ updatedAt: -1 }).limit(500);
  sendSuccess(res, { data: { notes: notes.map((n) => n.toPublic()) } });
}

export async function createNote(req, res) {
  const note = await Note.create({ ...req.body, user: req.user._id });
  sendSuccess(res, { status: 201, message: 'Note saved', data: { note: note.toPublic() } });
}

export async function updateNote(req, res) {
  const note = await findOwned(Note, req.params.id, req.user._id, 'Note');
  note.set(req.body);
  await note.save();
  sendSuccess(res, { message: 'Note updated', data: { note: note.toPublic() } });
}

export async function deleteNote(req, res) {
  const { deletedCount } = await Note.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw ApiError.notFound('Note not found');
  sendSuccess(res, { message: 'Note deleted' });
}

/* ---------------- Calendar ---------------- */
export async function listEvents(req, res) {
  const filter = { user: req.user._id };
  const { month, year } = req.query;
  if (month && year) {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    filter.date = { $gte: `${prefix}-01`, $lte: `${prefix}-31` };
  }
  const events = await CalendarEvent.find(filter).sort({ date: 1, createdAt: 1 }).limit(1000);
  sendSuccess(res, { data: { events: events.map((e) => e.toPublic()) } });
}

export async function createEvent(req, res) {
  const event = await CalendarEvent.create({ ...req.body, user: req.user._id });
  sendSuccess(res, { status: 201, message: 'Event added', data: { event: event.toPublic() } });
}

export async function updateEvent(req, res) {
  const event = await findOwned(CalendarEvent, req.params.id, req.user._id, 'Event');
  event.set(req.body);
  await event.save();
  sendSuccess(res, { message: 'Event updated', data: { event: event.toPublic() } });
}

export async function deleteEvent(req, res) {
  const { deletedCount } = await CalendarEvent.deleteOne({ _id: req.params.id, user: req.user._id });
  if (!deletedCount) throw ApiError.notFound('Event not found');
  sendSuccess(res, { message: 'Event deleted' });
}

/* ---------------- Deals / contacts ---------------- */
export async function listContacts(req, res) {
  const contacts = await Contact.find({ user: req.user._id })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .limit(500);
  sendSuccess(res, { data: { contacts: contacts.map((c) => c.toPublic()) } });
}

/** Creating a deal also drops a dated entry on the user's calendar (atomically). */
export async function createContact(req, res) {
  const { name, role, phone, dealNote } = req.body;
  let contact;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      [contact] = await Contact.create([{ user: req.user._id, name, role, phone, dealNote }], { session });
      await CalendarEvent.create(
        [
          {
            user: req.user._id,
            title: `New deal: ${name} (${ROLE_LABELS[role]})`.slice(0, 160),
            notes: dealNote,
            date: todayKey(),
            type: role === 'material_shop' ? 'delivery' : 'milestone',
          },
        ],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  sendSuccess(res, { status: 201, message: 'Deal added', data: { contact: contact.toPublic() } });
}

export async function deleteContact(req, res) {
  const contact = await findOwned(Contact, req.params.id, req.user._id, 'Contact');
  await Message.deleteMany({ contact: contact._id });
  await contact.deleteOne();
  sendSuccess(res, { message: 'Removed' });
}

export async function listMessages(req, res) {
  const contact = await findOwned(Contact, req.params.contactId, req.user._id, 'Contact');
  const messages = await Message.find({ contact: contact._id }).sort({ createdAt: 1 }).limit(1000);
  sendSuccess(res, { data: { messages: messages.map((m) => m.toPublic()) } });
}

export async function sendMessage(req, res) {
  const contact = await findOwned(Contact, req.params.contactId, req.user._id, 'Contact');
  const message = await Message.create({ contact: contact._id, user: req.user._id, content: req.body.content });
  contact.lastMessageAt = message.createdAt;
  contact.lastMessagePreview = message.content.slice(0, 120);
  await contact.save();
  sendSuccess(res, { status: 201, data: { chatMessage: message.toPublic() } });
}
