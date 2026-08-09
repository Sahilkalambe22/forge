import Home from "./Home";
import Navbar from "./components/Navbar";
import { useTheme } from "./hooks/useTheme";
export default function AppTest() {
  useTheme();
  Home();
  Navbar();
}