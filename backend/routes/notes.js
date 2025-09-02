const express = require('express');
const { body, validationResult } = require('express-validator');
const Note = require('../models/Note');
const User = require('../models/User');
const { authMiddleware, optionalAuth } = require('../middleware/auth');
const { upload, handleMulterError } = require('../middleware/upload');

const router = express.Router();

// @route   GET /api/notes
// @desc    Get all notes with filtering and pagination
// @access  Public
router.get('/', optionalAuth, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { isPublic: true, isApproved: true };

    if (req.query.subject) filter.subject = new RegExp(req.query.subject, 'i');
    if (req.query.course) filter.course = new RegExp(req.query.course, 'i');
    if (req.query.university) filter.university = new RegExp(req.query.university, 'i');
    if (req.query.year) filter.year = parseInt(req.query.year);
    if (req.query.semester) filter.semester = req.query.semester;
    if (req.query.category) filter.category = req.query.category;
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    // Sort options
    let sort = {};
    switch (req.query.sort) {
      case 'newest':
        sort = { createdAt: -1 };
        break;
      case 'oldest':
        sort = { createdAt: 1 };
        break;
      case 'popular':
        sort = { downloads: -1 };
        break;
      case 'likes':
        sort = { 'likes': -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }

    const notes = await Note.find(filter)
      .populate('uploader', 'name university')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    // Add like count and user's like status
    const notesWithLikes = notes.map(note => ({
      ...note,
      likeCount: note.likes ? note.likes.length : 0,
      isLikedByUser: req.user ? note.likes.some(like => like.user.toString() === req.user.id) : false,
      commentCount: note.comments ? note.comments.length : 0
    }));

    const total = await Note.countDocuments(filter);
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      notes: notesWithLikes,
      pagination: {
        currentPage: page,
        totalPages,
        totalNotes: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({ message: 'Server error fetching notes' });
  }
});

// @route   GET /api/notes/:id
// @desc    Get single note by ID
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate('uploader', 'name university course year')
      .populate('comments.user', 'name');

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if note is public or user is the owner
    if (!note.isPublic && (!req.user || note.uploader._id.toString() !== req.user.id)) {
      return res.status(403).json({ message: 'Note is private' });
    }

    const noteData = note.toObject();
    noteData.likeCount = note.likes.length;
    noteData.isLikedByUser = req.user ? note.likes.some(like => like.user.toString() === req.user.id) : false;
    noteData.commentCount = note.comments.length;

    res.json({
      success: true,
      note: noteData
    });
  } catch (error) {
    console.error('Get note error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error fetching note' });
  }
});

// @route   POST /api/notes
// @desc    Create a new note
// @access  Private
router.post('/', authMiddleware, upload.array('files', 5), handleMulterError, [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('course').notEmpty().withMessage('Course is required'),
  body('university').notEmpty().withMessage('University is required'),
  body('year').isInt({ min: 1, max: 6 }).withMessage('Year must be between 1 and 6'),
  body('semester').notEmpty().withMessage('Semester is required'),
  body('category').notEmpty().withMessage('Category is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one file is required' });
    }

    const {
      title,
      description,
      subject,
      course,
      university,
      year,
      semester,
      category,
      tags,
      isPublic
    } = req.body;

    // Process uploaded files
    const files = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      path: file.path
    }));

    // Parse tags if provided
    let parsedTags = [];
    if (tags) {
      parsedTags = typeof tags === 'string' ? tags.split(',').map(tag => tag.trim()) : tags;
    }

    const note = await Note.create({
      title,
      description,
      subject,
      course,
      university,
      year: parseInt(year),
      semester,
      category,
      tags: parsedTags,
      files,
      uploader: req.user.id,
      uploaderName: req.user.name,
      isPublic: isPublic !== 'false'
    });

    // Add note to user's uploaded notes
    await User.findByIdAndUpdate(req.user.id, {
      $push: { uploadedNotes: note._id }
    });

    const populatedNote = await Note.findById(note._id).populate('uploader', 'name university');

    res.status(201).json({
      success: true,
      note: populatedNote
    });
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ message: 'Server error creating note' });
  }
});

// @route   PUT /api/notes/:id
// @desc    Update a note
// @access  Private (only note owner)
router.put('/:id', authMiddleware, [
  body('title').optional().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().notEmpty().withMessage('Description cannot be empty'),
  body('subject').optional().notEmpty().withMessage('Subject cannot be empty'),
  body('year').optional().isInt({ min: 1, max: 6 }).withMessage('Year must be between 1 and 6')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.uploader.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to update this note' });
    }

    const { title, description, subject, course, university, year, semester, category, tags, isPublic } = req.body;
    const updateFields = {};

    if (title) updateFields.title = title;
    if (description) updateFields.description = description;
    if (subject) updateFields.subject = subject;
    if (course) updateFields.course = course;
    if (university) updateFields.university = university;
    if (year) updateFields.year = parseInt(year);
    if (semester) updateFields.semester = semester;
    if (category) updateFields.category = category;
    if (tags) {
      updateFields.tags = typeof tags === 'string' ? tags.split(',').map(tag => tag.trim()) : tags;
    }
    if (typeof isPublic !== 'undefined') updateFields.isPublic = isPublic;

    const updatedNote = await Note.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('uploader', 'name university');

    res.json({
      success: true,
      note: updatedNote
    });
  } catch (error) {
    console.error('Update note error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error updating note' });
  }
});

// @route   DELETE /api/notes/:id
// @desc    Delete a note
// @access  Private (only note owner)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    // Check if user is the owner
    if (note.uploader.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to delete this note' });
    }

    await Note.findByIdAndDelete(req.params.id);

    // Remove note from user's uploaded notes
    await User.findByIdAndUpdate(req.user.id, {
      $pull: { uploadedNotes: req.params.id }
    });

    res.json({
      success: true,
      message: 'Note deleted successfully'
    });
  } catch (error) {
    console.error('Delete note error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error deleting note' });
  }
});

// @route   POST /api/notes/:id/like
// @desc    Like/unlike a note
// @access  Private
router.post('/:id/like', authMiddleware, async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const existingLike = note.likes.find(like => like.user.toString() === req.user.id);

    if (existingLike) {
      // Unlike
      note.likes = note.likes.filter(like => like.user.toString() !== req.user.id);
    } else {
      // Like
      note.likes.push({ user: req.user.id });
    }

    await note.save();

    res.json({
      success: true,
      liked: !existingLike,
      likeCount: note.likes.length
    });
  } catch (error) {
    console.error('Like note error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error liking note' });
  }
});

// @route   POST /api/notes/:id/comment
// @desc    Add a comment to a note
// @access  Private
router.post('/:id/comment', authMiddleware, [
  body('text').notEmpty().withMessage('Comment text is required').isLength({ max: 300 }).withMessage('Comment cannot be more than 300 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const newComment = {
      user: req.user.id,
      userName: req.user.name,
      text: req.body.text
    };

    note.comments.push(newComment);
    await note.save();

    const populatedNote = await Note.findById(note._id).populate('comments.user', 'name');

    res.json({
      success: true,
      comments: populatedNote.comments
    });
  } catch (error) {
    console.error('Add comment error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error adding comment' });
  }
});

// @route   POST /api/notes/:id/download
// @desc    Increment download count
// @access  Public
router.post('/:id/download', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(
      req.params.id,
      { $inc: { downloads: 1 } },
      { new: true }
    );

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    res.json({
      success: true,
      downloads: note.downloads
    });
  } catch (error) {
    console.error('Download count error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error updating download count' });
  }
});

module.exports = router;
