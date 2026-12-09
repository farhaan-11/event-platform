import { APP_NAME } from "@app/shared";

// A placeholder page. The router and real pages come in C1.4.
function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <h1 className="text-3xl font-bold text-gray-800">{APP_NAME}</h1>
    </main>
  );
}

export default App;
