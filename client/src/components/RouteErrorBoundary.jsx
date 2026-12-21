import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('页面渲染错误:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '80px 24px', textAlign: 'center', color: '#e0e6f0' }}>
          <h1 style={{ color: '#00c6ff' }}>页面加载出错</h1>
          <p style={{ opacity: 0.8 }}>{this.state.error.message}</p>
          <Link to="/" style={{ color: '#1de9b6' }}>
            返回首页
          </Link>
        </div>
      );
    }
    return this.props.children;
  }
}
