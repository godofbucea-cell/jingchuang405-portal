import { Link } from 'react-router-dom';

export default function Projects() {
  return (
    <>
      <section
        className="hero"
        style={{
          backgroundImage: "url('/img/projects-bg.jpg')",
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="hero-content">
          <h1>项目与机器人</h1>
          <p>在精创405工作室，我们专注于智能机器人研发、自动化系统设计与创新工程实践。</p>
          <p>团队拥有多款自主研发机器人，活跃于各类国家级与国际赛事。</p>
          <Link to="/awards">
            <button type="button">查看荣誉成果</button>
          </Link>
        </div>
      </section>

      <section className="project-section" style={{ background: 'rgba(0,0,0,0.6)', padding: '80px 0' }}>
        <div className="project-container" style={{ width: '80%', margin: 'auto', textAlign: 'center', color: '#fff' }}>
          <h2>代表性项目</h2>
          <p>以下是部分已完成与正在研发的机器人项目：</p>
          <div
            className="project-grid"
            style={{ display: 'flex', justifyContent: 'center', gap: '40px', flexWrap: 'wrap', marginTop: '40px' }}
          >
            <div className="project-card" style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '16px', padding: '20px', width: '300px' }}>
              <img src="/img/robot1.jpg" alt="机器人项目1" style={{ width: '100%', borderRadius: '10px' }} />
              <h3 style={{ marginTop: '15px' }}>自动循迹机器人</h3>
              <p>基于红外与超声波传感器的自主导航系统。</p>
            </div>
            <div className="project-card" style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '16px', padding: '20px', width: '300px' }}>
              <img src="/img/robot2.jpg" alt="机器人项目2" style={{ width: '100%', borderRadius: '10px' }} />
              <h3 style={{ marginTop: '15px' }}>智能机械臂</h3>
              <p>采用机器视觉算法实现自动抓取与分拣。</p>
            </div>
            <div className="project-card" style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '16px', padding: '20px', width: '300px' }}>
              <img src="/img/robot3.jpg" alt="机器人项目3" style={{ width: '100%', borderRadius: '10px' }} />
              <h3 style={{ marginTop: '15px' }}>步行仿生机器人</h3>
              <p>以仿生结构设计实现多地形行走与姿态控制。</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
