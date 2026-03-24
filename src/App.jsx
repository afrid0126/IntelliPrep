import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Topics from './pages/Topics';
import TopicDetail from './pages/TopicDetail';
import StudyPlan from './pages/StudyPlan';
import Practice from './pages/Practice';
import Analytics from './pages/Analytics';
import Upload from './pages/Upload';
import AIMentor from './pages/AIMentor';
import FlashCards from './pages/FlashCards';
import StudyRooms from './pages/StudyRooms';
import PYQIntelligence from './pages/PYQIntelligence';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="topics" element={<Topics />} />
          <Route path="topics/:title" element={<TopicDetail />} />
          <Route path="study-plan" element={<StudyPlan />} />
          <Route path="practice" element={<Practice />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="upload" element={<Upload />} />
          <Route path="mentor" element={<AIMentor />} />
          <Route path="flashcards" element={<FlashCards />} />
          <Route path="study-rooms" element={<StudyRooms />} />
          <Route path="pyq" element={<PYQIntelligence />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
