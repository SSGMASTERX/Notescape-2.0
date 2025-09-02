import React from 'react';
import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="container" style={{ marginTop: '2rem' }}>
      {/* Hero Section */}
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h1 style={{ fontSize: '3rem', marginBottom: '1rem', color: '#3b82f6' }}>
          Welcome to Notescape
        </h1>
        <p style={{ fontSize: '1.2rem', marginBottom: '2rem', color: '#6b7280' }}>
          Share your knowledge, access quality notes, and excel in your studies
        </p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <Link to="/register" className="btn btn-primary" style={{ fontSize: '1.1rem' }}>
            Get Started
          </Link>
          <Link to="/login" className="btn btn-outline" style={{ fontSize: '1.1rem' }}>
            Sign In
          </Link>
        </div>
      </div>

      {/* Features Section */}
      <div style={{ marginTop: '3rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem' }}>Why Choose Notescape?</h2>
        <div className="grid grid-cols-3">
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📝</div>
            <h3>Share Notes</h3>
            <p>Upload and share your class notes, assignments, and study materials with fellow students.</p>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
            <h3>Find Resources</h3>
            <p>Search and discover high-quality notes from students in your university and course.</p>
          </div>
          <div className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🤝</div>
            <h3>Build Community</h3>
            <p>Connect with other students, like and comment on notes, and build your academic reputation.</p>
          </div>
        </div>
      </div>

      {/* Call to Action */}
      <div className="card" style={{ textAlign: 'center', marginTop: '3rem', backgroundColor: '#f8fafc' }}>
        <h2>Ready to get started?</h2>
        <p style={{ marginBottom: '1.5rem' }}>Join thousands of students already sharing knowledge on Notescape.</p>
        <Link to="/register" className="btn btn-primary">
          Create Your Account
        </Link>
      </div>
    </div>
  );
};

export default Home;
