/** Authored data for mini-games that aren't derived from the term bank. */

export interface SortSet {
  id: string;
  title: string;
  buckets: [string, string] | [string, string, string];
  /** [item, bucketIndex, short why] */
  items: [string, number, string][];
}

export const SORT_SETS: SortSet[] = [
  {
    id: 'sup-unsup', title: 'Supervised or Unsupervised?', buckets: ['Supervised', 'Unsupervised'],
    items: [
      ['Predict spam from emails labeled spam/not spam', 0, 'Labels provided'],
      ['Group customers by shopping habits, no labels', 1, 'Finding structure without labels'],
      ['Predict house price from past sales', 0, 'Past prices are labels'],
      ['Find unusual network traffic patterns', 1, 'No labels of what’s unusual'],
      ['Recognize digits from labeled handwriting', 0, 'Each image has its digit label'],
      ['Organize news articles into topics automatically', 1, 'Topics discovered, not given'],
      ['Diagnose X-rays using doctor-labeled scans', 0, 'Doctor diagnoses are labels'],
      ['Compress images by learning patterns in pixels', 1, 'No target labels'],
    ],
  },
  {
    id: 'class-reg', title: 'Classification or Regression?', buckets: ['Classification', 'Regression'],
    items: [
      ['Will it rain tomorrow? (yes/no)', 0, 'A category'],
      ['How many millimeters of rain tomorrow?', 1, 'A number'],
      ['Which breed is this dog?', 0, 'A category'],
      ['What will this used car sell for?', 1, 'A number'],
      ['Is this transaction fraud?', 0, 'A category'],
      ['How many minutes until the bus arrives?', 1, 'A number'],
      ['Which emoji fits this message?', 0, 'A category'],
      ['Predict a player’s season batting average', 1, 'A number'],
    ],
  },
  {
    id: 'train-infer', title: 'Training or Inference?', buckets: ['Training', 'Inference'],
    items: [
      ['Adjusting weights after seeing a batch of examples', 0, 'Learning happens'],
      ['Your phone recognizing your face to unlock', 1, 'Using a trained model'],
      ['Running gradient descent for 10 epochs', 0, 'Learning loop'],
      ['A chatbot answering your question', 1, 'Using a trained model'],
      ['Computing loss on a batch and backpropagating', 0, 'Learning step'],
      ['A translator app converting a menu photo', 1, 'Using a trained model'],
      ['Fine-tuning a model on customer emails', 0, 'More learning'],
      ['A spam filter checking a new email', 1, 'Prediction on new input'],
    ],
  },
  {
    id: 'gen-disc', title: 'Generative or Discriminative?', buckets: ['Generates content', 'Labels/decides'],
    items: [
      ['Creating a picture from a text prompt', 0, 'Makes new content'],
      ['Flagging a comment as toxic', 1, 'Assigns a label'],
      ['Writing a short story', 0, 'Makes new content'],
      ['Detecting tumors in a scan', 1, 'Classifies regions'],
      ['Composing a background music track', 0, 'Makes new content'],
      ['Sorting photos into “cats” and “dogs”', 1, 'Assigns a label'],
      ['Producing a synthetic voice reading a book', 0, 'Makes new audio'],
      ['Deciding if a review is positive', 1, 'Assigns a label'],
    ],
  },
  {
    id: 'fp-fn', title: 'False Positive or False Negative?', buckets: ['False positive', 'False negative'],
    items: [
      ['Smoke alarm goes off from toast', 0, 'Alarm without real fire'],
      ['Spam lands in your inbox', 1, 'Missed a real spam'],
      ['Airport scanner flags a harmless belt', 0, 'Alarm without real threat'],
      ['Medical test says healthy, but patient is sick', 1, 'Missed a real case'],
      ['Face unlock opens for your sibling', 0, 'Accepted wrong person'],
      ['Fraud detector misses a stolen card purchase', 1, 'Missed real fraud'],
      ['Plagiarism checker flags original writing', 0, 'Alarm without real copying'],
      ['Security camera misses an intruder', 1, 'Missed a real event'],
    ],
  },
  {
    id: 'over-under', title: 'Overfitting or Underfitting?', buckets: ['Overfitting', 'Underfitting'],
    items: [
      ['99% train accuracy, 60% test accuracy', 0, 'Memorized training data'],
      ['55% train accuracy, 54% test accuracy', 1, 'Too simple to learn'],
      ['Model memorized the noise in its data', 0, 'Too flexible'],
      ['Straight line fit to a clearly curved pattern', 1, 'Too simple'],
      ['Huge model trained on just 20 examples', 0, 'Easy to memorize'],
      ['Training stopped after one tiny step', 1, 'Barely learned'],
      ['Validation loss rising while training loss falls', 0, 'Classic overfitting sign'],
      ['Both training and validation loss stay high', 1, 'Not learning enough'],
    ],
  },
  {
    id: 'safe-risky', title: 'Smart AI Use or Risky?', buckets: ['Smart use', 'Risky'],
    items: [
      ['Asking AI to quiz you before a test', 0, 'Supports learning'],
      ['Pasting your password into a chatbot', 1, 'Never share secrets'],
      ['Fact-checking AI claims with reliable sources', 0, 'Good AI literacy'],
      ['Sharing a shocking video before checking its source', 1, 'Could be a deepfake'],
      ['Asking AI to explain a confusing concept differently', 0, 'Great use'],
      ['Turning in an AI essay as your own work', 1, 'Academic integrity issue'],
      ['Using a family code word against voice scams', 0, 'Smart defense'],
      ['Trusting an AI’s medical advice instead of a doctor', 1, 'Over-reliance'],
      ['Telling a chatbot your home address', 1, 'Protect personal info'],
      ['Asking AI for feedback on your own draft', 0, 'Helps you improve'],
    ],
  },
  {
    id: 'modality', title: 'Which Field of AI?', buckets: ['Vision', 'Language', 'Robotics'],
    items: [
      ['Reading license plates from camera images', 0, 'Images'],
      ['Summarizing a long article', 1, 'Text'],
      ['A robot arm sorting recycling', 2, 'Physical action'],
      ['Detecting pedestrians in video', 0, 'Images'],
      ['Translating Spanish to Korean', 1, 'Text'],
      ['A drone navigating through a forest', 2, 'Physical action'],
      ['Spotting defects in factory photos', 0, 'Images'],
      ['Answering customer-support chats', 1, 'Text'],
      ['A robot vacuum mapping your room', 2, 'Physical action'],
    ],
  },
  {
    id: 'myth-fact', title: 'Myth or Fact?', buckets: ['Fact', 'Myth'],
    items: [
      ['LLMs can state false things confidently', 0, 'Hallucinations are real'],
      ['AI chatbots have feelings like humans', 1, 'No evidence they feel emotions like people'],
      ['AI models learn patterns from data', 0, 'Core idea of ML'],
      ['AI is always objective because it’s math', 1, 'It can inherit bias from data'],
      ['More data and compute often improve models', 0, 'Scaling laws'],
      ['AI-text detectors are always accurate', 1, 'They make many errors'],
      ['Models have a knowledge cutoff date', 0, 'Training data ends somewhere'],
      ['Neural networks are exact copies of the brain', 1, 'Only loosely inspired'],
    ],
  },
  {
    id: 'symbolic-ml', title: 'Hand-Written Rules or Learned?', buckets: ['Hand-written rules', 'Learned from data'],
    items: [
      ['IF temperature > 30 THEN turn on fan', 0, 'A human wrote the rule'],
      ['Spam filter that improves from your reports', 1, 'Learns from examples'],
      ['1970s expert system with 600 medical rules', 0, 'Classic symbolic AI'],
      ['Face unlock trained on many photos', 1, 'Learned'],
      ['Tax software following the tax code', 0, 'Explicit rules'],
      ['Music recommendations from listening history', 1, 'Learned'],
      ['Traffic light on a fixed timer', 0, 'Simple rules'],
      ['Chatbot trained on huge amounts of text', 1, 'Learned'],
    ],
  },
];

/** "AI or Not?" — is this system using AI/machine learning? [description, isAI, why] */
export const AI_OR_NOT: [string, boolean, string][] = [
  ['A thermostat that turns on heat below 19°C', false, 'A fixed rule, no learning.'],
  ['A spam filter that gets better as you mark emails as spam', true, 'It learns from your feedback.'],
  ['A calculator app', false, 'Exact arithmetic, no learning.'],
  ['Your photos app finding all pictures of your dog', true, 'Image recognition is ML.'],
  ['A microwave timer', false, 'Simple countdown.'],
  ['A streaming service suggesting shows you might like', true, 'A recommender system.'],
  ['An elevator going to the floor you pressed', false, 'Button logic, no learning.'],
  ['Voice typing turning speech into text', true, 'Speech recognition models.'],
  ['A traffic light on a fixed 60-second cycle', false, 'A timer.'],
  ['A map app predicting traffic delays', true, 'Learned from historical and live data.'],
  ['A light that turns on when it detects motion', false, 'A sensor triggering a rule.'],
  ['A bank flagging an unusual purchase', true, 'Anomaly detection learned from patterns.'],
  ['A spell checker that only matches a word list', false, 'Dictionary lookup.'],
  ['Autocomplete that predicts your next word', true, 'A language model.'],
  ['A vending machine giving change', false, 'Fixed logic.'],
  ['A camera app blurring the background behind you', true, 'Image segmentation.'],
  ['A digital alarm clock', false, 'A timer.'],
  ['A game opponent that adapts to your play style', true, 'Learns from your behavior.'],
  ['A website sorting products by price, low to high', false, 'A sorting algorithm, not learning.'],
  ['A translation app reading a sign through your camera', true, 'OCR plus machine translation.'],
  ['A password checker requiring 8+ characters', false, 'A simple rule.'],
  ['A robot vacuum learning your home’s layout', true, 'Mapping and learned navigation.'],
  ['A car’s cruise control holding 100 km/h', false, 'Classic control system.'],
  ['A car keeping its lane by watching road markings', true, 'Computer vision.'],
  ['An automatic door that opens when you step on a mat', false, 'Pressure switch.'],
  ['An app identifying a song playing nearby', true, 'Audio fingerprinting with learned features.'],
  ['A spreadsheet adding up a column', false, 'Formula math.'],
  ['A chatbot answering questions in full sentences', true, 'A language model.'],
  ['A washing machine with a fixed 40-minute program', false, 'Preset program.'],
  ['Photo app making a “memories” video of your best shots', true, 'Picks and ranks with ML.'],
  ['An ATM checking your PIN', false, 'Exact match check.'],
  ['A smart speaker understanding “play something relaxing”', true, 'Speech + language understanding.'],
  ['A website showing a random quote each day', false, 'Random selection.'],
  ['An email app suggesting quick replies', true, 'A language model suggests replies.'],
  ['A metronome ticking at 120 BPM', false, 'A timer.'],
  ['A drawing app turning your sketch into a realistic image', true, 'Generative AI.'],
  ['A parking garage counting free spaces with entry sensors', false, 'Counting events.'],
  ['A security camera recognizing a package delivery', true, 'Object detection.'],
  ['A game with enemies that follow a fixed patrol path', false, 'Scripted behavior.'],
  ['A fitness app detecting your squats via camera', true, 'Pose estimation.'],
];

export interface Pipeline {
  id: string;
  title: string;
  steps: string[];
  explain: string;
}

export const PIPELINES: Pipeline[] = [
  { id: 'ml-workflow', title: 'Build a machine learning model', steps: ['Define the problem', 'Collect data', 'Clean and label data', 'Split into train/validation/test', 'Train the model', 'Evaluate on the test set', 'Deploy and monitor'], explain: 'Data work comes first; the test set is used only at the end; deployment needs monitoring.' },
  { id: 'training-step', title: 'One training step', steps: ['Take a batch of examples', 'Forward pass to get predictions', 'Compute the loss', 'Backpropagate to get gradients', 'Optimizer updates the weights'], explain: 'Predict → measure error → assign blame → adjust.' },
  { id: 'rag', title: 'Answer a question with RAG', steps: ['User asks a question', 'Embed the question', 'Search the vector database', 'Retrieve the most relevant chunks', 'Add chunks to the prompt', 'Model writes a grounded answer with citations'], explain: 'Retrieve first, then generate.' },
  { id: 'llm-lifecycle', title: 'Make a chat assistant', steps: ['Gather a huge text dataset', 'Pretrain with next-token prediction', 'Fine-tune on instruction examples', 'Train with human feedback (RLHF)', 'Red-team and evaluate safety', 'Release to users'], explain: 'Pretraining builds ability; fine-tuning and feedback shape behavior; safety testing before release.' },
  { id: 'llm-response', title: 'How a chatbot replies', steps: ['You type a message', 'Text is split into tokens', 'Tokens become embeddings', 'Transformer layers apply attention', 'Model outputs next-token probabilities', 'A token is sampled and the loop repeats'], explain: 'Generation happens one token at a time.' },
  { id: 'cnn', title: 'How a CNN classifies an image', steps: ['Input image pixels', 'Convolution filters detect edges', 'Deeper filters detect shapes and parts', 'Pooling shrinks feature maps', 'Dense layers combine features', 'Softmax outputs class probabilities'], explain: 'From pixels to edges to parts to objects to probabilities.' },
  { id: 'diffusion', title: 'Generate an image with diffusion', steps: ['Write a text prompt', 'Encode the prompt', 'Start from random noise', 'Repeatedly denoise guided by the prompt', 'Decode into the final image'], explain: 'Noise is gradually sculpted into an image that matches the prompt.' },
  { id: 'agent-loop', title: 'An agent fixes a bug', steps: ['Read the bug report', 'Plan an approach', 'Inspect the relevant code', 'Edit the code', 'Run the tests', 'Read results and repeat if failing', 'Report back to the human'], explain: 'Act, observe, adjust — and keep a human in the loop.' },
  { id: 'rl', title: 'A reinforcement learning step', steps: ['Agent observes the state', 'Policy chooses an action', 'Environment returns new state and reward', 'Agent updates its policy'], explain: 'Observe → act → reward → learn.' },
  { id: 'voice-assistant', title: 'Ask a voice assistant the weather', steps: ['Microphone hears your voice', 'Speech recognition converts to text', 'Language model figures out intent', 'Assistant calls a weather API', 'Answer is written as text', 'Text-to-speech speaks the answer'], explain: 'Hear → understand → use tool → respond → speak.' },
  { id: 'history', title: 'AI history in order', steps: ['Turing’s Imitation Game (1950)', 'Dartmouth Workshop names AI (1956)', 'ELIZA chatbot (1966)', 'Deep Blue beats Kasparov (1997)', 'AlexNet wins ImageNet (2012)', 'Transformer paper (2017)', 'Chat assistants go mainstream (2022)'], explain: 'Seven decades of AI milestones.' },
  { id: 'fact-check', title: 'Check a viral AI-looking video', steps: ['Pause before sharing', 'Find the original source', 'Look for provenance or labels', 'Check trusted news or fact-checkers', 'Decide whether to share'], explain: 'Slow down, trace the source, verify.' },
];
