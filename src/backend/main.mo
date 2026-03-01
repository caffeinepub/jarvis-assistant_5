import Text "mo:core/Text";
import Time "mo:core/Time";
import Array "mo:core/Array";
import List "mo:core/List";
import Int "mo:core/Int";
import Iter "mo:core/Iter";

actor {
  let history = List.empty<(Text, Text)>();

  public shared ({ caller }) func processCommand(command : Text) : async Text {
    let response = handleCommand(command);
    history.add((command, response));
    if (history.size() > 20) {
      let historyArray = history.toArray();
      history.clear();
      let newHistory = historyArray.sliceToArray(1, historyArray.size());
      history.addAll(newHistory.values());
    };
    response;
  };

  func handleCommand(command : Text) : Text {
    let lowerCommand = command.toLower();

    if (containsAny(lowerCommand, ["hello", "hi", "hey"])) {
      return "Greetings, sir. This is Jarvis, your digital assistant. How may I assist you today?";
    };

    if (containsAny(lowerCommand, ["time", "date", "day"])) {
      let now = Time.now();
      let nanos = now % 1_000_000_000;
      let micros = nanos / 1_000;
      return "Current time is " # Int.abs(micros).toText() # " microseconds since epoch.";
    };

    if (containsAny(lowerCommand, ["can you do", "your abilities", "what can you"])) {
      return "I can assist with time queries, math, jokes, interesting facts, and general information requests.";
    };

    if (lowerCommand.contains(#text "joke")) {
      let jokes = ["Why did the computer squeak? Because its mouse was broken.", "Why did the chip go to school? To improve its processing power."];
      return jokes[0];
    };

    if (containsAny(lowerCommand, ["fact", "interesting"])) {
      let facts = ["The first computer virus was created in 1983.", "The internet was invented in 1983."];
      return facts[0];
    };

    if (containsAny(lowerCommand, ["weather", "temperature", "forecast"])) {
      return "Weather functionality is currently unavailable. Please try again later.";
    };

    if (containsAny(lowerCommand, ["who are you", "what are you", "your name"])) {
      return "I am Jarvis, your AI assistant created to help you with various tasks.";
    };

    if (containsAny(lowerCommand, ["goodbye", "bye", "see you"])) {
      return "Farewell, sir. Have a productive day.";
    };

    "I'm sorry, sir. I couldn't quite understand that command.";
  };

  func containsAny(text : Text, keywords : [Text]) : Bool {
    keywords.values().any(func(keyword) { text.contains(#text keyword) });
  };

  public query ({ caller }) func getCommandHistory() : async [(Text, Text)] {
    history.toArray();
  };

  public shared ({ caller }) func clearHistory() : async () {
    history.clear();
  };
};
