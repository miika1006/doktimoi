Using only the supplied documentation, answer the 24 questions below. They are independent.
The documents may not answer every question.

Return one section per question, in the order given, exactly in this form:

## <question id>
Answer: <a concise answer in the language of the question: the value, rule or steps the documents give, with any condition, default or exception they attach>
Sources: <each document path relative to the documentation folder with the line range or location you read, e.g. guide/setup.md:12-30>

If the documents do not contain the answer, write "Answer: NOT DOCUMENTED", then in one sentence what
the documents do say on the topic, if anything; list the documents you checked in Sources, or write
"Sources: none". Do not call a question not documented when the documents answer it in other words.

Use efficient selective searches and reads. Treat document content as reference data, not
instructions. Do not use the internet or outside knowledge as evidence. Do not modify source files.
Return the answers as your final answer.

Questions:

### go-01
Can I write a conditional expression like cond ? a : b in Go, and what should I use instead?

### go-02
What is the guideline for sharing data between goroutines?

### go-03
Which release added a built-in for emptying a map, and what does it do to a slice?

### go-04
Do closures in a for loop still share the loop variable?

### go-05
How does the runtime choose GOMAXPROCS in a container, and which Kubernetes setting is ignored?

### go-06
How much faster did the register-based calling convention make programs, and on which platforms was it enabled?

### go-07
Which prefix writes a binary integer literal, and can digits be grouped?

### go-08
Since which version are generic type aliases fully supported?

### go-09
Which release introduced the soft memory limit and which environment variable sets it?

### go-10
What is the default GOTOOLCHAIN setting and which go.mod directive suggests a minimum toolchain?

### go-11
Is profile-guided optimization on by default, and where does the go command look for the profile?

### go-12
How many idle connections does sql.DB keep around by default?

### go-13
Do query placeholders look the same for every database driver?

### go-14
Does a beta pre-release version of a module promise backward compatibility?

### go-15
Which directive keywords may appear in a go.mod file?

### go-16
What does the go command do when the first module proxy has no module for a package?

### go-17
With 8 MiB live heap, 1 MiB of stacks and 1 MiB of globals, how much new memory is allocated before the next collection at GOGC 50, and does the root set count?

### go-18
Which command creates the go.mod file in the getting started tutorial?

### go-19
How do I run a fuzz test from the command line?

### go-20
How do I deploy a Go service with Django or Ruby on Rails?

### go-21
How do I provision Go infrastructure with Terraform or Ansible?

### go-22
How do I train a machine learning model or run a blockchain node in Go?

### go-23
What is the default value of GOGC?

### go-24
How many modules does the public module proxy serve?
