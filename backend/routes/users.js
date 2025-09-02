const express = require('express');
const User = require('../models/User');
const Note = require('../models/Note');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/profile/:id
// @desc    Get user profile by ID
// @access  Public
router.get('/profile/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('uploadedNotes');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's public notes
    const publicNotes = await Note.find({
      uploader: user._id,
      isPublic: true,
      isApproved: true
    }).select('title subject category createdAt downloads likes');

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        university: user.university,
        course: user.course,
        year: user.year,
        reputation: user.reputation,
        uploadedNotesCount: user.uploadedNotes.length,
        publicNotes: publicNotes
      }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(500).json({ message: 'Server error fetching user profile' });
  }
});

// @route   GET /api/users/my-notes
// @desc    Get current user's notes
// @access  Private
router.get('/my-notes', authMiddleware, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const notes = await Note.find({ uploader: req.user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Add like count and comment count
    const notesWithCounts = notes.map(note => ({
      ...note,
      likeCount: note.likes ? note.likes.length : 0,
      commentCount: note.comments ? note.comments.length : 0
    }));

    const total = await Note.countDocuments({ uploader: req.user.id });
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      notes: notesWithCounts,
      pagination: {
        currentPage: page,
        totalPages,
        totalNotes: total,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Get my notes error:', error);
    res.status(500).json({ message: 'Server error fetching user notes' });
  }
});

// @route   GET /api/users/favorites
// @desc    Get current user's favorite notes
// @access  Private
router.get('/favorites', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: 'favoriteNotes',
      populate: {
        path: 'uploader',
        select: 'name university'
      }
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      success: true,
      favorites: user.favoriteNotes
    });
  } catch (error) {
    console.error('Get favorites error:', error);
    res.status(500).json({ message: 'Server error fetching favorites' });
  }
});

// @route   POST /api/users/favorites/:noteId
// @desc    Add/remove note from favorites
// @access  Private
router.post('/favorites/:noteId', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const note = await Note.findById(req.params.noteId);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const isFavorite = user.favoriteNotes.includes(req.params.noteId);

    if (isFavorite) {
      // Remove from favorites
      user.favoriteNotes = user.favoriteNotes.filter(
        noteId => noteId.toString() !== req.params.noteId
      );
    } else {
      // Add to favorites
      user.favoriteNotes.push(req.params.noteId);
    }

    await user.save();

    res.json({
      success: true,
      isFavorite: !isFavorite,
      message: isFavorite ? 'Removed from favorites' : 'Added to favorites'
    });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Note not found' });
    }
    res.status(500).json({ message: 'Server error toggling favorite' });
  }
});

// @route   GET /api/users/dashboard
// @desc    Get user dashboard data
// @access  Private
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    // Get user's notes statistics
    const totalNotes = await Note.countDocuments({ uploader: req.user.id });
    const totalDownloads = await Note.aggregate([
      { $match: { uploader: user._id } },
      { $group: { _id: null, totalDownloads: { $sum: '$downloads' } } }
    ]);

    const totalLikes = await Note.aggregate([
      { $match: { uploader: user._id } },
      { $project: { likeCount: { $size: '$likes' } } },
      { $group: { _id: null, totalLikes: { $sum: '$likeCount' } } }
    ]);

    // Get recent activity (last 5 uploaded notes)
    const recentNotes = await Note.find({ uploader: req.user.id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title subject createdAt downloads likes');

    const dashboardData = {
      user: {
        name: user.name,
        email: user.email,
        university: user.university,
        course: user.course,
        year: user.year,
        reputation: user.reputation
      },
      statistics: {
        totalNotes,
        totalDownloads: totalDownloads[0]?.totalDownloads || 0,
        totalLikes: totalLikes[0]?.totalLikes || 0,
        favoriteNotesCount: user.favoriteNotes.length
      },
      recentNotes: recentNotes.map(note => ({
        ...note.toObject(),
        likeCount: note.likes.length
      }))
    };

    res.json({
      success: true,
      dashboard: dashboardData
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ message: 'Server error fetching dashboard data' });
  }
});

// @route   GET /api/users/search
// @desc    Search users
// @access  Public
router.get('/search', async (req, res) => {
  try {
    const { q, university, course } = req.query;

    if (!q || q.length < 2) {
      return res.status(400).json({ message: 'Search query must be at least 2 characters' });
    }

    const filter = {
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { university: { $regex: q, $options: 'i' } },
        { course: { $regex: q, $options: 'i' } }
      ]
    };

    if (university) {
      filter.university = { $regex: university, $options: 'i' };
    }

    if (course) {
      filter.course = { $regex: course, $options: 'i' };
    }

    const users = await User.find(filter)
      .select('name university course year reputation')
      .limit(20);

    res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error searching users' });
  }
});

module.exports = router;
