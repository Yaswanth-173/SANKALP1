import { Router } from 'express';
import * as c from '../controllers/personal.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate, validObjectId } from '../middleware/validate.js';
import * as v from '../validators/personal.validators.js';

// Each user's private notes, calendar and deal log. Ownership is enforced in
// every query (`user: req.user._id`), never taken from the client.
export const notesRouter = Router().use(requireAuth);
notesRouter.get('/', c.listNotes);
notesRouter.post('/', validate({ body: v.noteCreateSchema }), c.createNote);
notesRouter.patch('/:id', validObjectId('id'), validate({ body: v.noteUpdateSchema }), c.updateNote);
notesRouter.delete('/:id', validObjectId('id'), c.deleteNote);

export const calendarRouter = Router().use(requireAuth);
calendarRouter.get('/events', validate({ query: v.eventListQuery }), c.listEvents);
calendarRouter.post('/events', validate({ body: v.eventCreateSchema }), c.createEvent);
calendarRouter.patch('/events/:id', validObjectId('id'), validate({ body: v.eventUpdateSchema }), c.updateEvent);
calendarRouter.delete('/events/:id', validObjectId('id'), c.deleteEvent);

export const messagesRouter = Router().use(requireAuth);
messagesRouter.get('/contacts', c.listContacts);
messagesRouter.post('/contacts', validate({ body: v.contactCreateSchema }), c.createContact);
messagesRouter.delete('/contacts/:id', validObjectId('id'), c.deleteContact);
messagesRouter.get('/contacts/:contactId/messages', validObjectId('contactId'), c.listMessages);
messagesRouter.post(
  '/contacts/:contactId/messages',
  validObjectId('contactId'),
  validate({ body: v.messageCreateSchema }),
  c.sendMessage,
);
