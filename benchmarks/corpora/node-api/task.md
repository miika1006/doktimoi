Using only the supplied documentation, answer the 25 questions below. They are independent.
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

### na-01
How many listeners can I attach to one event before Node complains, and is that a hard cap?

### na-02
What queue length does server.listen use for pending connections if I leave the backlog out?

### na-03
What happens when I pass a huge or tiny delay to setInterval?

### na-04
How long does an HTTP server wait on an idle keep-alive connection by default?

### na-05
What is the default limit for the size of incoming HTTP headers, and did it ever change?

### na-06
Which values are allowed for the CPU/memory cost of crypto.scrypt, and what is the default?

### na-07
Which process exit status means I gave Node an unknown option?

### na-08
What buffer size do streams use before applying backpressure if I do not set highWaterMark, and does object mode differ?

### na-09
How does the cluster module distribute incoming connections by default, and is it the same on every OS?

### na-10
Does util.parseArgs fail when it sees an option I did not declare?

### na-11
Which file open flag appends but refuses to open an existing path?

### na-12
What is the octal value for owner write permission in the fs constants?

### na-13
Which dns convenience function returns certificate authority authorization records?

### na-14
What port does the URL class assume for the ftp scheme?

### na-15
Which encoding does the label latin2 resolve to in TextDecoder?

### na-16
When does Buffer.allocUnsafe take memory from the shared pool, and how big is that pool by default?

### na-17
If I set the old-generation heap limit for a Worker and also pass --max-old-space-size, which one wins?

### na-18
Why is checking with fs.exists before opening a file discouraged?

### na-19
How many test files does the test runner execute in parallel by default, and does that change if isolation is turned off?

### na-20
On Windows, does path.basename drop a .html suffix from a file that ends in .HTML?

### na-21
How do I query a GraphQL endpoint or connect to MongoDB with the built-in modules?

### na-22
How do I deploy a Node app to Kubernetes or talk to PostgreSQL from the standard library?

### na-23
What is the default value of net.Server maxConnections?

### na-24
How do I create a WebSocket server using only built-in Node modules?

### na-25
What is the maximum request body size that http.createServer accepts by default?
