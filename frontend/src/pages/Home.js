import React, { useState, useEffect } from 'react';
import WalletConnect from '../components/WalletConnect';

function Home() {
  const [posts, setPosts] = useState([]);
  const [textareaValue, setTextareaValue] = useState('');
  const [account, setAccount] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    fetch('/api/posts')
      .then((res) => res.json())
      .then((data) => setPosts(Array.isArray(data) ? data : []))
      .catch((error) => {
        console.error('Error fetching posts:', error);
        setStatus('feed_error');
      });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!textareaValue) return alert('Vui lòng nhập nội dung!');
    if (!account) return alert('Kết nối wallet trước để chia sẻ on-chain!');

    try {
      const response = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userAddress: account, content: textareaValue }),
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) {
        const updatedPosts = await fetch('/api/posts').then((res) => res.json());
        setPosts(Array.isArray(updatedPosts) ? updatedPosts : []);
        setTextareaValue('');
        setStatus('shared_ok');
        alert('Chia sẻ thành công! Điểm thưởng đã được cộng (mock chain / local).');
      } else {
        setStatus(body?.error?.code || 'share_error');
        alert(body?.error?.message || 'Lỗi khi chia sẻ!');
      }
    } catch (error) {
      console.error('Error posting:', error);
      alert('Lỗi kết nối!');
    }
  };

  const handleLike = async (postId) => {
    if (!account) return alert('Kết nối wallet để like!');
    const response = await fetch(`/api/like/${postId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userAddress: account }),
    });
    if (!response.ok) {
      alert('Like thất bại');
      return;
    }
    const updatedPosts = await fetch('/api/posts').then((res) => res.json());
    setPosts(Array.isArray(updatedPosts) ? updatedPosts : []);
  };

  return (
    <div className="container mx-auto p-4 bg-gray-100 min-h-screen">
      <h1 className="text-4xl font-bold text-center mb-6 text-blue-600">Chào Mừng Đến Nhà Chung!</h1>
      <p className="text-center mb-8 text-lg">
        Sandbox MXH (testgrok) — học tập / chia sẻ. On-chain mặc định là MOCK local; không deposit.
      </p>
      {status ? <p className="text-center text-sm text-gray-500 mb-2">status: {status}</p> : null}

      <div className="text-center mb-6">
        <WalletConnect onAccountChange={setAccount} />
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md mb-8">
        <textarea
          value={textareaValue}
          onChange={(e) => setTextareaValue(e.target.value)}
          placeholder="Chia sẻ suy nghĩ, kiến thức hoặc sản phẩm của bạn trong Nhà Chung..."
          className="w-full p-4 border border-gray-300 rounded-md mb-4 resize-none h-32"
        />
        <button type="submit" className="bg-blue-500 text-white px-6 py-2 rounded-md hover:bg-blue-600">
          Đăng Chia Sẻ (Mock On-Chain)
        </button>
      </form>

      <div className="feed space-y-6">
        {posts.length === 0 ? (
          <p className="text-center text-gray-500">Chưa có bài chia sẻ nào. Hãy là người đầu tiên!</p>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="post bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center mb-4">
                <span className="font-semibold mr-2">{post.user || 'Người dùng ẩn danh'}</span>
                <span className="text-gray-500 text-sm">{new Date(post.timestamp).toLocaleString()}</span>
              </div>
              <p className="mb-4">{post.content}</p>
              <div className="flex space-x-4">
                <button type="button" onClick={() => handleLike(post.id)} className="text-blue-500 hover:underline">
                  Like ({post.likes || 0}) - + Điểm
                </button>
                <button type="button" className="text-green-500 hover:underline">
                  Share
                </button>
                <span className="text-gray-500">Điểm: {post.points || 0}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Home;
