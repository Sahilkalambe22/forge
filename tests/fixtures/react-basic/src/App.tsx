
import Home from "./Home";
import Navbar from "./components/Navbar";
import { useTheme } from "./hooks/useTheme";

function UnusedWidget() {
  return null;
}

export default function App() {
  useTheme();
  Home();
  Navbar();
}
