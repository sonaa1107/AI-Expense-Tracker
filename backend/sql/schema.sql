create table users(
    id serial primary key,
    name varchar(100) not null,
    email varchar(40) not null unique,
    password_hash varchar(255) not null,
    currency varchar(3) default 'USD',
    created_at timestamp default NOW()
);

create table categories(
    id serial primary key,
    user_id int not null references users(id) on delete cascade,
    name varchar(40)not null,
    type varchar(10) not null check (type in('income','expense')),
    icon varchar(40),
    color varchar(10),
    is_default boolean default false,
    created_at timestamp default NOW(),
    unique(user_id,name,type)
);

create table transactions(
    id serial primary key,
    user_id int not null references users(id) on delete cascade,
    category_id int references categories(id) on delete set null,
    amount numeric(12,2) not null check (amount>0),
    type varchar(10) not null check (type in('income','expense')),
    description varchar(255),
    notes text,
    transaction_date date not null,
    created_at timestamp default NOW()
);

create index idx_txn_user_date on transactions(user_id,transaction_date desc);

create index idx_txn_category on transactions(category_id);

create table budgets(
    id serial primary key,
    user_id int not null references users(id) on delete cascade,
    category_id int references categories(id) on delete cascade,
    amount numeric(12,2) not null check (amount>0),
    period varchar(10) not null default 'monthly' check(period in('weekly','monthly')),
    start_date date not null,
    created_at timestamp default NOW(),
    unique(user_id,category_id,period)
);

create table ai_insights(
    id serial primary key,
    user_id int not null references users(id) on delete cascade,
    insight_type varchar(50) not null,
    period_start date,
    period_end date,
    content_json JSONB not null,
    created_at timestamp default NOW()
);

create index idx_insights_user_created on ai_insights(user_id,created_at desc);
