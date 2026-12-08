import { useEffect, useState } from 'react';
import API from './api';
import './index.css';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isRegister, setIsRegister] = useState(false);
  const [authForm, setAuthForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    bio: '',
  });
  const [authError, setAuthError] = useState('');

  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [content, setContent] = useState('');
  const [image, setImage] = useState('');
  const [commentInputs, setCommentInputs] = useState({});
  const [bioInput, setBioInput] = useState(user?.bio || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [submittingPost, setSubmittingPost] = useState(false);

  const loadData = async () => {
    try {
      const [postsRes, usersRes] = await Promise.all([
        API.get('/posts'),
        API.get('/users'),
      ]);
      setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
      }
    }
  };

  useEffect(() => {
    if (user) {
      setBioInput(user.bio || '');
      loadData();
    }
  }, [user]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login';
      const payload = isRegister
        ? authForm
        : { email: authForm.email, password: authForm.password };

      const { data } = await API.post(endpoint, payload);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data));
      setUser(data);
    } catch (err) {
      setAuthError(err.response?.data?.message || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setPosts([]);
    setUsers([]);
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) {
      setStatusMsg('Please write something in the post box');
      return;
    }

    setSubmittingPost(true);
    try {
      const { data } = await API.post('/posts', {
        content: content.trim(),
        image: image.trim(),
      });
      setPosts((prev) => [data, ...prev]);
      setContent('');
      setImage('');
      setStatusMsg('Post published!');
      setTimeout(() => setStatusMsg(''), 2500);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to create post';
      setStatusMsg(msg);
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      const { data } = await API.put(`/posts/${postId}/like`);
      setPosts((prev) => prev.map((p) => (p._id === postId ? data : p)));
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Could not update like');
    }
  };

  const handleAddComment = async (e, postId) => {
    e.preventDefault();
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;
    try {
      const { data } = await API.post(`/posts/${postId}/comment`, {
        text: text.trim(),
      });
      setPosts((prev) => prev.map((p) => (p._id === postId ? data : p)));
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Could not add comment');
    }
  };

  const handleFollowToggle = async (targetId) => {
    try {
      const { data } = await API.put(`/users/${targetId}/follow`);
      const updatedUser = { ...user, following: data.currentUserFollowing };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      loadData();
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Could not update follow');
    }
  };

  const handleUpdateBio = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.put('/users/profile', {
        name: user.name,
        bio: bioInput,
      });
      const updatedUser = { ...user, bio: data.bio };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setStatusMsg('Profile updated!');
      setTimeout(() => setStatusMsg(''), 2500);
    } catch (err) {
      setStatusMsg(err.response?.data?.message || 'Could not update bio');
    }
  };

  if (!user) {
    return (
      <div className="auth-container">
        <div className="card auth-card">
          <h1>PulseFeed</h1>
          <p className="muted">CodeAlpha Social Media Platform</p>

          <form onSubmit={handleAuthSubmit} className="stack">
            {isRegister && (
              <>
                <input
                  type="text"
                  placeholder="Full Name"
                  value={authForm.name}
                  onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  required
                />
                <input
                  type="text"
                  placeholder="Username (e.g. shivamyadav76)"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                  required
                />
              </>
            )}
            <input
              type="email"
              placeholder="Email address"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              required
            />
            {isRegister && (
              <input
                type="text"
                placeholder="Short Bio (optional)"
                value={authForm.bio}
                onChange={(e) => setAuthForm({ ...authForm, bio: e.target.value })}
              />
            )}
            {authError && <p className="error-text">{authError}</p>}
            <button type="submit" className="btn-primary">
              {isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <button
            type="button"
            className="btn-link"
            onClick={() => {
              setIsRegister(!isRegister);
              setAuthError('');
            }}
          >
            {isRegister
              ? 'Already have an account? Sign in'
              : "Don't have an account? Register"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h2>PulseFeed</h2>
          <span className="muted">@{user.username}</span>
        </div>
        {statusMsg && <span className="status-badge">{statusMsg}</span>}
        <button type="button" onClick={handleLogout} className="btn-secondary">
          Logout
        </button>
      </header>

      <main className="layout-grid">
        <aside className="sidebar">
          <div className="card stack">
            <h3>{user.name}</h3>
            <p className="muted">@{user.username}</p>
            <div className="stats-row">
              <span>
                <strong>{user.following?.length || 0}</strong> Following
              </span>
              <span>
                <strong>
                  {users.find((u) => u._id === user._id)?.followers?.length ||
                    user.followers?.length ||
                    0}
                </strong>{' '}
                Followers
              </span>
            </div>
            <form onSubmit={handleUpdateBio} className="stack">
              <textarea
                rows="2"
                placeholder="Write your bio..."
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
              />
              <button type="submit" className="btn-secondary">
                Save Bio
              </button>
            </form>
          </div>

          <div className="card stack">
            <h3>People</h3>
            {users
              .filter((u) => u._id !== user._id)
              .map((person) => {
                const isFollowing = user.following?.includes(person._id);
                return (
                  <div key={person._id} className="person-row">
                    <div>
                      <strong>{person.name}</strong>
                      <div className="muted">@{person.username}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleFollowToggle(person._id)}
                      className={isFollowing ? 'btn-secondary' : 'btn-primary'}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                );
              })}
            {users.filter((u) => u._id !== user._id).length === 0 && (
              <p className="muted">No other users registered yet.</p>
            )}
          </div>
        </aside>

        <section className="feed-column stack">
          <form onSubmit={handleCreatePost} className="card stack">
            <h3>Create Post</h3>
            <textarea
              rows="3"
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Image URL (optional)"
              value={image}
              onChange={(e) => setImage(e.target.value)}
            />
            <button
              type="submit"
              className="btn-primary"
              disabled={submittingPost}
            >
              {submittingPost ? 'Posting...' : 'Post Update'}
            </button>
          </form>

          {posts.map((post) => {
            const isLiked = post.likes?.includes(user._id);
            return (
              <article key={post._id} className="card stack">
                <div className="post-header">
                  <div>
                    <strong>{post.author?.name || 'User'}</strong>{' '}
                    <span className="muted">@{post.author?.username || 'member'}</span>
                  </div>
                  <span className="muted">
                    {post.createdAt
                      ? new Date(post.createdAt).toLocaleDateString()
                      : ''}
                  </span>
                </div>

                <p className="post-content">{post.content}</p>
                {post.image && (
                  <img src={post.image} alt="Post visual" className="post-image" />
                )}

                <div className="post-actions">
                  <button
                    type="button"
                    onClick={() => handleLike(post._id)}
                    className={isLiked ? 'btn-like active' : 'btn-like'}
                  >
                    {isLiked ? 'Liked' : 'Like'} ({post.likes?.length || 0})
                  </button>
                  <span className="muted">
                    {post.comments?.length || 0} Comments
                  </span>
                </div>

                <div className="comments-box stack">
                  {post.comments?.map((c, idx) => (
                    <div key={c._id || idx} className="comment-item">
                      <strong>@{c.user?.username || 'user'}:</strong> {c.text}
                    </div>
                  ))}

                  <form
                    onSubmit={(e) => handleAddComment(e, post._id)}
                    className="comment-form"
                  >
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={commentInputs[post._id] || ''}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({
                          ...prev,
                          [post._id]: e.target.value,
                        }))
                      }
                    />
                    <button type="submit" className="btn-secondary">
                      Comment
                    </button>
                  </form>
                </div>
              </article>
            );
          })}

          {posts.length === 0 && (
            <div className="card">
              <p className="muted">No posts yet. Be the first to post!</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}