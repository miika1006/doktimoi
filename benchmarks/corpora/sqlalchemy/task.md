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

### sa-01
If pool_pre_ping keeps failing, how many times does it try before I get the database error?

### sa-02
Which dialect package do I need to connect to IBM Netezza from SQLAlchemy 2.1?

### sa-03
One of my columns has a server_default, but for a particular object I want NULL stored. Setting the attribute to None still gives me the default, so what should I assign instead?

### sa-04
We have PgBouncer in transaction mode between our app and PostgreSQL. Which engine or pool settings do we have to change because of it?

### sa-05
If an UPDATE sets a column to the value it already had, does that row still count in result.rowcount?

### sa-06
I turned on INFO logging for SQLAlchemy while the app was already running, but an open Session still doesn't print its SQL. When does the change take effect?

### sa-07
How long can a constraint name from my naming convention get on PostgreSQL before SQLAlchemy shortens it?

### sa-08
My JSON column is wrapped with MutableDict.as_mutable(). Will the ORM also notice when I change a value inside a nested dictionary?

### sa-09
My mapped dataclass fills a column through default_factory, but rows I add with a plain insert() statement don't get that value. What should I use instead?

### sa-10
What are the default batch sizes: how many parent keys does selectinload put into one query, and how many rows does insertmanyvalues put into one INSERT?

### sa-11
What happens to the association object in between when I set a scalar association proxy to None?

### sa-12
We still pass future=True to create_engine from our 1.4 days. Is that a problem in 2.x, or can it stay?

### sa-13
What is the oldest SQL Server version we can still use with SQLAlchemy 2.1?

### sa-14
Which kind of bulk INSERT, UPDATE or DELETE through Session.execute() can't give me rows back with returning()?

### sa-15
What column type do I get on PostgreSQL when I annotate an attribute as Mapped[Literal['new', 'done']]?

### sa-16
In our tests the Session is bound to a connection whose outer transaction gets rolled back at the end. How do I set up the Session so that the tested code can call commit() and rollback() without touching that outer transaction?

### sa-17
What is the recommended way to get the result of a select() into a pandas DataFrame?

### sa-18
I added ?mode=ro to the file URL of my SQLite database, but the option seems to be ignored. What is missing?

### sa-19
We run several asyncio event loops in separate threads. Can they all share a single AsyncEngine?

### sa-20
If I update rows with session.execute(update(User).where(...)) instead of changing loaded objects, is my version_id_col still checked, and do my before_update listeners run?

### sa-21
After switching from psycopg2 to psycopg, my INET columns come back as ipaddress objects. How do I get plain strings again?

### sa-22
By default, how many seconds does a request wait for a free connection from the pool before it fails with an error?

### sa-23
My relationship has cascade="all, delete" and passive_deletes=True, and the foreign key is ON DELETE CASCADE. When I delete a parent, for which children does the ORM still send its own DELETE?

### sa-24
Which options of Identity() can I actually use on SQL Server?

### sa-25
Does selectinload work for models that have a composite primary key?
