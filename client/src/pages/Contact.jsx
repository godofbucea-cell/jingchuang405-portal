import { useState } from 'react';
import { usePageStyles } from '../hooks/usePageStyles';

export default function Contact() {
  usePageStyles('/css/contact.css');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      alert('请填写完整信息！');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert('请输入有效的邮箱地址！');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, message }),
      });
      const data = await res.json();
      if (data.success) {
        alert('留言已发送！感谢您的联系！');
        form.reset();
      } else {
        alert(data.message || '留言发送失败，请稍后重试！');
      }
    } catch {
      alert('留言发送失败，请检查网络连接后重试！');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="contact-section">
        <div className="contact-container">
          <h1>联系我们</h1>
          <p className="subtitle">如有合作意向、赛事交流或加入工作室意愿，欢迎联系我们！</p>

          <div className="contact-info">
            <div className="info-box">
              <h3>学生负责人</h3>
              <p>
                <strong>姓名：</strong>甘立发
              </p>
            </div>
            <div className="info-box">
              <h3>实验室地址</h3>
              <p>北京建筑大学工程实践创新中心 405 室</p>
            </div>
          </div>

          <form id="contact-form" onSubmit={handleSubmit}>
            <input type="text" id="name" name="name" placeholder="您的姓名" required />
            <input type="email" id="email" name="email" placeholder="您的邮箱" required />
            <textarea id="message" name="message" placeholder="您的留言或个人信息..." required />
            <button type="submit" disabled={submitting}>
              {submitting ? '提交中...' : '发送留言'}
            </button>
          </form>
        </div>
      </section>
  );
}
