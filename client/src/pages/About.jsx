import { Link } from 'react-router-dom';

export default function About() {
  return (
    <>
      <section
        className="hero"
        style={{
          backgroundImage: "url('/img/about-bg.jpg')",
          backgroundPosition: 'center',
          backgroundSize: 'cover',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="hero-content">
          <h1>关于我们</h1>
          <p>精创405工作室隶属于北京建筑大学工程实践创新中心，致力于智能机器人与工程创新领域的科研与竞赛。</p>
          <p>团队秉承“创新、协作、实干”的精神，多次在国家级、省级赛事中获得优异成绩。</p>
          <Link to="/members">
            <button type="button">了解团队成员</button>
          </Link>
        </div>
      </section>
    </>
  );
}
