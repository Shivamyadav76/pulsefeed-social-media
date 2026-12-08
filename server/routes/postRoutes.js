const express = require('express');
const Post = require('../models/Post');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('author', 'name username bio followers following')
      .populate('comments.user', 'name username')
      .sort({ createdAt: -1 });

    return res.json(posts);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to fetch posts' });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    const content = req.body?.content ? String(req.body.content).trim() : '';
    const image = req.body?.image ? String(req.body.image).trim() : '';

    if (!content) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const createdPost = await Post.create({
      author: req.user._id,
      content,
      image,
    });

    const populatedPost = await Post.findById(createdPost._id)
      .populate('author', 'name username bio followers following')
      .populate('comments.user', 'name username');

    return res.status(201).json(populatedPost);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to create post' });
  }
});

router.put('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const userIdStr = req.user._id.toString();
    const alreadyLiked = post.likes.some((id) => id.toString() === userIdStr);

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userIdStr);
    } else {
      post.likes.push(req.user._id);
    }

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate('author', 'name username bio followers following')
      .populate('comments.user', 'name username');

    return res.json(updatedPost);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to toggle like' });
  }
});

router.post('/:id/comment', protect, async (req, res) => {
  try {
    const text = req.body?.text ? String(req.body.text).trim() : '';
    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({
      user: req.user._id,
      text,
    });

    await post.save();

    const updatedPost = await Post.findById(post._id)
      .populate('author', 'name username bio followers following')
      .populate('comments.user', 'name username');

    return res.status(201).json(updatedPost);
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to add comment' });
  }
});

module.exports = router;